import { defineModule } from '@/core/modules/types';

export default defineModule({
  contract: 1,
  id: 'calculator',
  kind: 'feature',
  version: '0.2.0',
  nameKey: 'calculator:name',
  defaultStatus: 'disabled',
  minRole: 'user',
  routes: [{ path: '', shell: 'app', load: () => import('./pages/CalculatorPage') }],
  menu: { labelKey: 'calculator:menu', icon: 'calculator', order: 10, shell: 'app' },
  widgets: [{ id: 'calculator.quick', size: 'sm', order: 10, load: () => import('./widgets/QuickCalc') }],
  emits: [],
  listens: [],
  api: { tables: [], rpc: [], functions: [] },
});
