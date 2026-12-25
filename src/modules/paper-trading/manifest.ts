import { defineModule } from '@/core/modules/types';
import { startWatching } from './data/store';

export default defineModule({
  contract: 1,
  id: 'paper-trading',
  kind: 'feature',
  version: '0.2.0',
  nameKey: 'paper-trading:name',
  defaultStatus: 'disabled',
  minRole: 'user',
  routes: [{ path: '', shell: 'app', load: () => import('./pages/PaperTradingPage') }],
  menu: { labelKey: 'paper-trading:menu', icon: 'coins', order: 30, shell: 'app' },
  widgets: [{ id: 'paper-trading.open', size: 'md', order: 30, load: () => import('./widgets/OpenTrades') }],
  emits: ['trade.closed'],
  listens: ['session.changed'],
  activate: startWatching,
  api: { tables: ['paper_trades'], rpc: [], functions: [] },
});
