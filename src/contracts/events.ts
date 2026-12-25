/** The only list of events modules may exchange. Adding an event means editing this file, with owner approval (rule D05). */
export interface EventMap {
  'alert.requested': {
    /** i18n key, never text. */
    messageKey: string;
    params?: Record<string, string | number>;
    severity: 'info' | 'warning' | 'critical';
    sourceModule: string;
    /** For example "journal.reminder:2026-12-13". */
    dedupeKey?: string;
  };
  'session.changed': { userId: string | null };
  'journal.entry.created': { entryId: string };
  /** A simulated or real trade was closed; a journal may record it. */
  'trade.closed': {
    symbol: string;
    direction: 'buy' | 'sell';
    volume: number;
    entry: number;
    exit: number;
    stopLoss: number | null;
    takeProfit: number | null;
    /** Result in account currency (USD), costs included. */
    pnl: number;
    closedAt: string;
  };
}

export type EventType = keyof EventMap;

/** Compile-time exhaustive: forgetting a key here is a type error, so the runtime list can never drift from EventMap. */
const EVENT_TYPE_FLAGS: Record<EventType, true> = {
  'alert.requested': true,
  'session.changed': true,
  'journal.entry.created': true,
  'trade.closed': true,
};

export const EVENT_TYPES = Object.keys(EVENT_TYPE_FLAGS) as EventType[];

export const isEventType = (value: unknown): value is EventType =>
  typeof value === 'string' && Object.hasOwn(EVENT_TYPE_FLAGS, value);
