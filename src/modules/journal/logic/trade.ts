/** Trade arithmetic and statistics. Pure functions. */
import { now as siteNow } from '@/shared/time/clock';
import { positionResult } from '@/shared/market/contract';
import type { Entry, EntrySummary, Trade } from '../data/journal.schemas';

const round = (n: number) => Math.round(n * 100) / 100;

/** Result before costs, when the symbol's contract size is known and the trade is complete. */
export const grossResult = (
  t: Pick<Trade, 'symbol' | 'direction' | 'volume' | 'entry_price' | 'exit_price'>,
) => positionResult(t, t.exit_price);

/** Commission is a cost; swap is signed (as in 0.17). */
export const netResult = (gross: number, commission: number | null, swap: number | null) =>
  round(gross - (commission ?? 0) + (swap ?? 0));

export const tradeTime = (e: EntrySummary) => e.traded_at ?? e.created_at;

export interface Stats {
  trades: number;
  wins: number;
  losses: number;
  /** Percent of decided trades, null when there are none. */
  winRate: number | null;
  net: number;
  /** Gross profit over gross loss; null without a loss. */
  profitFactor: number | null;
  maxDrawdown: number;
  /** Percent of the trades that answered "did you follow the plan?" with yes. */
  onPlan: number | null;
  today: number;
  /** Running total, oldest trade first. */
  equity: number[];
}

export function tradeStats(entries: EntrySummary[], now = siteNow()): Stats {
  const trades = entries
    .filter((e) => e.pnl !== null)
    .sort((a, b) => tradeTime(a).localeCompare(tradeTime(b)));
  const wins = trades.filter((t) => t.pnl! > 0);
  const losses = trades.filter((t) => t.pnl! < 0);
  const sum = (list: EntrySummary[]) => list.reduce((total, t) => total + t.pnl!, 0);
  const equity: number[] = [];
  let total = 0;
  let peak = 0;
  let maxDrawdown = 0;
  for (const t of trades) {
    total = round(total + t.pnl!);
    peak = Math.max(peak, total);
    maxDrawdown = Math.max(maxDrawdown, peak - total);
    equity.push(total);
  }
  const answered = trades.filter((t) => t.followed_plan !== null);
  const decided = wins.length + losses.length;
  const day = (iso: string) => new Date(iso).toDateString();
  return {
    trades: trades.length,
    wins: wins.length,
    losses: losses.length,
    winRate: decided ? (wins.length / decided) * 100 : null,
    net: total,
    profitFactor: losses.length ? sum(wins) / -sum(losses) : null,
    maxDrawdown: round(maxDrawdown),
    onPlan: answered.length ? (answered.filter((t) => t.followed_plan).length / answered.length) * 100 : null,
    today: round(sum(trades.filter((t) => day(tradeTime(t)) === now.toDateString()))),
    equity,
  };
}

const CSV_COLUMNS = [
  'traded_at',
  'title',
  'symbol',
  'direction',
  'volume',
  'entry_price',
  'exit_price',
  'stop_loss',
  'take_profit',
  'commission',
  'swap',
  'pnl',
  'followed_plan',
  'emotion',
  'body',
] as const;

/** Text that a spreadsheet could run as a formula is prefixed with an apostrophe. Numbers stay numbers. */
export function csvCell(value: unknown): string {
  if (value === null || value === undefined) return '';
  let text = String(value);
  if (typeof value === 'string' && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export const toCsv = (entries: Entry[]): string =>
  `\uFEFF${[CSV_COLUMNS.join(','), ...entries.map((e) => CSV_COLUMNS.map((c) => csvCell(e[c])).join(','))].join('\r\n')}\r\n`;
