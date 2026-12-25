import { bus } from '@/core/events/bus';
import { reportError } from '@/core/errors/report';
import { getSession } from '@/core/session/store';
import { netResult } from '../logic/trade';
import { createEntry } from './journal.repository';
import { NO_TRADE, SYMBOL_PATTERN } from './journal.schemas';

/** While the journal is open: a trade another module closed is written down. */
export function startRecording(): () => void {
  return bus.on('trade.closed', (t) => {
    if (getSession().status !== 'authenticated' || !SYMBOL_PATTERN.test(t.symbol)) return;
    void createEntry({
      title: `${t.symbol} ${t.direction}`,
      body: '',
      trade: {
        ...NO_TRADE,
        symbol: t.symbol,
        direction: t.direction,
        volume: t.volume,
        entry_price: t.entry,
        exit_price: t.exit,
        stop_loss: t.stopLoss,
        take_profit: t.takeProfit,
        pnl: netResult(t.pnl, 0, 0),
        traded_at: t.closedAt,
      },
    }).catch((error) => reportError(error, { moduleId: 'journal', code: 'JOURNAL_RECORD_FAILED' }));
  });
}
