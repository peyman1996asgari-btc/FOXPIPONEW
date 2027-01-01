import { now, nowMs } from '../time/clock';
/**
 * The single live price source of the app (ported from 0.17.4.3 price-hub). One scheduler polls only the symbols
 * somebody is showing, pauses in hidden tabs, and never presents an old or daily reference value as live.
 */
export const SYMBOLS = ['XAUUSD', 'BTCUSD', 'ETHUSD', 'EURUSD'] as const;
export type SymbolId = (typeof SYMBOLS)[number];

export interface SymbolInfo {
  id: SymbolId;
  label: string;
  decimals: number;
  intervalMs: number;
  staleMs: number;
  /** A daily reference rate, never labelled live. */
  delayed: boolean;
}

export const SYMBOL_INFO: Record<SymbolId, SymbolInfo> = {
  XAUUSD: {
    id: 'XAUUSD',
    label: 'XAU/USD',
    decimals: 2,
    intervalMs: 20_000,
    staleMs: 180_000,
    delayed: false,
  },
  BTCUSD: {
    id: 'BTCUSD',
    label: 'BTC/USD',
    decimals: 2,
    intervalMs: 10_000,
    staleMs: 180_000,
    delayed: false,
  },
  ETHUSD: {
    id: 'ETHUSD',
    label: 'ETH/USD',
    decimals: 2,
    intervalMs: 10_000,
    staleMs: 180_000,
    delayed: false,
  },
  EURUSD: {
    id: 'EURUSD',
    label: 'EUR/USD',
    decimals: 4,
    intervalMs: 900_000,
    staleMs: 36 * 3_600_000,
    delayed: true,
  },
};

export type QuoteStatus = 'waiting' | 'live' | 'delayed' | 'stale' | 'error';

export interface Quote {
  symbol: SymbolId;
  price: number | null;
  /** Time of the price itself, not of the download. */
  at: number;
  status: QuoteStatus;
  /** Change against the first price this device saw today (UTC). */
  changePct: number | null;
}

interface Raw {
  price: number;
  at: number;
  stale?: boolean;
}

async function getJson(url: string): Promise<unknown> {
  const response = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(12_000) });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

const field = (value: unknown, key: string): unknown =>
  typeof value === 'object' && value !== null ? (value as Record<string, unknown>)[key] : undefined;

const positive = (value: unknown): number => {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) throw new Error('invalid price');
  return n;
};

export function parseGold(data: unknown, now: number): Raw {
  const price = positive(field(data, 'spot_usd_oz'));
  const at = Date.parse(String(field(data, 'updated_at') ?? field(data, 'price_as_of') ?? ''));
  if (price < 100 || price > 100_000 || !Number.isFinite(at)) throw new Error('invalid price');
  const state = field(field(data, 'data_state'), 'status');
  const age = now - at;
  return {
    price,
    at,
    stale:
      state === 'stale' ||
      state === 'unavailable' ||
      field(data, 'stale') === true ||
      age > 180_000 ||
      age < -60_000,
  };
}

async function crypto(pair: 'BTC' | 'ETH'): Promise<Raw> {
  try {
    const data = await getJson(`https://api.coinbase.com/v2/prices/${pair}-USD/spot`);
    return { price: positive(field(field(data, 'data'), 'amount')), at: nowMs() };
  } catch {
    const data = await getJson(`https://api.binance.com/api/v3/ticker/price?symbol=${pair}USDT`);
    return { price: positive(field(data, 'price')), at: nowMs() };
  }
}

const PROVIDERS: Record<SymbolId, () => Promise<Raw>> = {
  XAUUSD: async () => parseGold(await getJson('https://xaus.com/api/v1/spot?compact=1'), nowMs()),
  BTCUSD: () => crypto('BTC'),
  ETHUSD: () => crypto('ETH'),
  EURUSD: async () => {
    const data = await getJson('https://api.frankfurter.app/latest?from=EUR&to=USD');
    const at = Date.parse(`${String(field(data, 'date'))}T16:00:00Z`);
    return { price: positive(field(field(data, 'rates'), 'USD')), at: Number.isFinite(at) ? at : nowMs() };
  },
};

const BASE_KEY = 'pxbase.foxpipo';

function dayOpen(symbol: SymbolId, price: number): number {
  const day = now().toISOString().slice(0, 10);
  try {
    const all = JSON.parse(localStorage.getItem(BASE_KEY) ?? '{}') as Record<
      string,
      { day: string; open: number }
    >;
    const saved = all[symbol];
    if (saved?.day === day && saved.open > 0) return saved.open;
    localStorage.setItem(BASE_KEY, JSON.stringify({ ...all, [symbol]: { day, open: price } }));
  } catch {
    // Storage unavailable: the change is then measured from this price.
  }
  return price;
}

const waiting = (symbol: SymbolId): Quote => ({
  symbol,
  price: null,
  at: 0,
  status: 'waiting',
  changePct: null,
});

const state = new Map<SymbolId, Quote>(SYMBOLS.map((s) => [s, waiting(s)]));
const listeners = new Map<SymbolId, Set<() => void>>();
const tried = new Map<SymbolId, number>();
const busy = new Set<SymbolId>();
let timer: ReturnType<typeof setInterval> | undefined;

function publish(symbol: SymbolId, next: Quote) {
  state.set(symbol, next);
  listeners.get(symbol)?.forEach((fn) => fn());
}

export async function refreshQuote(symbol: SymbolId): Promise<void> {
  if (busy.has(symbol)) return;
  busy.add(symbol);
  tried.set(symbol, nowMs());
  try {
    const raw = await PROVIDERS[symbol]();
    const info = SYMBOL_INFO[symbol];
    const old = raw.stale || nowMs() - raw.at > info.staleMs;
    const open = dayOpen(symbol, raw.price);
    publish(symbol, {
      symbol,
      price: raw.price,
      at: raw.at,
      status: old ? 'stale' : info.delayed ? 'delayed' : 'live',
      changePct: ((raw.price - open) / open) * 100,
    });
  } catch {
    const last = state.get(symbol) ?? waiting(symbol);
    publish(symbol, { ...last, status: last.price === null ? 'error' : 'stale' });
  } finally {
    busy.delete(symbol);
  }
}

function tick(force = false) {
  if (typeof document !== 'undefined' && document.hidden) return;
  for (const [symbol, set] of listeners) {
    if (set.size === 0) continue;
    if (force || nowMs() - (tried.get(symbol) ?? 0) >= SYMBOL_INFO[symbol].intervalMs)
      void refreshQuote(symbol);
  }
}

// Coming back to the page or getting the connection back asks for every price at once.
const onVisible = () => tick(true);

export function getQuote(symbol: SymbolId): Quote {
  return state.get(symbol) ?? waiting(symbol);
}

/** Polls the symbol while at least one subscriber exists. Returns the unsubscribe function. */
export function subscribeQuote(symbol: SymbolId, listener: () => void): () => void {
  const set = listeners.get(symbol) ?? new Set();
  listeners.set(symbol, set);
  set.add(listener);
  if (!timer) {
    timer = setInterval(() => tick(), 5_000);
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('online', onVisible);
  }
  if (nowMs() - (tried.get(symbol) ?? 0) >= SYMBOL_INFO[symbol].intervalMs) void refreshQuote(symbol);
  return () => {
    set.delete(listener);
    if ([...listeners.values()].every((s) => s.size === 0) && timer) {
      clearInterval(timer);
      timer = undefined;
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('online', onVisible);
    }
  };
}
