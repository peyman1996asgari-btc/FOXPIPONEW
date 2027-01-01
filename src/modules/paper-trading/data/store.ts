/** The signed-in person's trades, and the watcher that closes them at their stop or target while the app is open. */
import { useEffect, useSyncExternalStore } from 'react';
import { bus } from '@/core/events/bus';
import { reportError } from '@/core/errors/report';
import { getSession, useSession } from '@/core/session/store';
import { autoRefresh } from '@/shared/time/autoRefresh';
import { positionResult } from '@/shared/market/contract';
import { getQuote, subscribeQuote } from '@/shared/market/quotes';
import type { SymbolId } from '@/shared/market/quotes';
import { triggered } from '../logic/trading';
import { closeTrade, listTrades, openTrade, updateLevels } from './trades.repository';
import type { CloseReason, NewTrade, PaperTrade } from './trades.repository';

export interface TradesState {
  phase: 'idle' | 'loading' | 'failed' | 'ready';
  owner: string | null;
  trades: PaperTrade[];
}

const EMPTY: TradesState = { phase: 'idle', owner: null, trades: [] };
let state: TradesState = EMPTY;
const listeners = new Set<() => void>();
const watched = new Map<SymbolId, () => void>();
const closing = new Set<string>();

function set(next: TradesState): void {
  state = next;
  watch();
  listeners.forEach((l) => l());
}

/** Follows the price of every symbol that has an open trade with a stop or a target, and no others. */
function watch(): void {
  const needed = new Set(
    state.trades
      .filter((t) => t.status === 'open' && (t.stop_loss ?? t.take_profit) !== null)
      .map((t) => t.symbol),
  );
  for (const [symbol, stop] of watched)
    if (!needed.has(symbol)) {
      stop();
      watched.delete(symbol);
    }
  for (const symbol of needed)
    if (!watched.has(symbol))
      watched.set(
        symbol,
        subscribeQuote(symbol, () => check(symbol)),
      );
}

function check(symbol: SymbolId): void {
  const quote = getQuote(symbol);
  // Only a live price may close a trade: never an old or a daily reference value.
  if (quote.status !== 'live' || quote.price === null) return;
  for (const trade of state.trades) {
    const reason = trade.symbol === symbol ? triggered(trade, quote.price) : null;
    if (reason)
      void close(trade, quote.price, reason).catch((error) => report(error, 'PAPER_AUTOCLOSE_FAILED'));
  }
}

const report = (error: unknown, code: string) => reportError(error, { moduleId: 'paper-trading', code });

export function resetTrades(): void {
  closing.clear();
  set(EMPTY);
}

export async function loadTrades(): Promise<void> {
  const session = getSession();
  if (session.status !== 'authenticated') return resetTrades();
  const owner = session.user.id;
  if (state.owner !== owner) set({ phase: 'loading', owner, trades: [] });
  try {
    const trades = await listTrades();
    if (state.owner === owner) set({ phase: 'ready', owner, trades });
  } catch (error) {
    report(error, 'PAPER_LIST_FAILED');
    // A failed background refresh keeps what is already on screen.
    if (state.owner === owner && state.phase !== 'ready') set({ phase: 'failed', owner, trades: [] });
  }
}

export async function open(trade: NewTrade): Promise<void> {
  const created = await openTrade(trade);
  set({ ...state, trades: [created, ...state.trades] });
}

export async function edit(trade: PaperTrade, stop: number | null, target: number | null): Promise<void> {
  const saved = await updateLevels(trade.id, stop, target);
  // Closed meanwhile, here or in another tab: show what is really there.
  if (!saved) return void (await loadTrades());
  set({ ...state, trades: state.trades.map((t) => (t.id === saved.id ? saved : t)) });
}

export async function close(trade: PaperTrade, price: number, reason: CloseReason): Promise<void> {
  const pnl = positionResult(trade, price);
  if (pnl === null || closing.has(trade.id)) return;
  closing.add(trade.id);
  try {
    const closed = await closeTrade(trade.id, price, pnl, reason);
    if (!closed) return void (await loadTrades());
    set({ ...state, trades: state.trades.map((t) => (t.id === closed.id ? closed : t)) });
    bus.emit('trade.closed', {
      symbol: closed.symbol,
      direction: closed.direction,
      volume: closed.volume,
      entry: closed.entry_price,
      exit: price,
      stopLoss: closed.stop_loss,
      takeProfit: closed.take_profit,
      pnl,
      closedAt: closed.closed_at ?? new Date().toISOString(),
    });
  } finally {
    closing.delete(trade.id);
  }
}

/** While the module is open: load the trades and keep watching them; forget everything on sign-out. */
export function startWatching(): () => void {
  void loadTrades();
  const stop = bus.on('session.changed', () => void loadTrades());
  // Trades opened or changed on another device appear by themselves.
  const stopRefresh = autoRefresh(() => void loadTrades(), 30_000);
  return () => {
    stop();
    stopRefresh();
    resetTrades();
  };
}

export function useTrades(): TradesState {
  const session = useSession();
  const userId = session.status === 'authenticated' ? session.user.id : null;
  useEffect(() => {
    if (userId) void loadTrades();
  }, [userId]);
  const current = useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
    () => state,
  );
  // Never show one person's rows to the next.
  return current.owner === userId ? current : { ...EMPTY, phase: 'loading' };
}
