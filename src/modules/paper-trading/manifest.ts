import { defineModule } from '@/core/modules/types';

export default defineModule({
  contract: 1,
  id: 'paper-trading',
  kind: 'feature',
  version: '0.1.0',
  nameKey: 'paper-trading:name',
  defaultStatus: 'disabled',
  minRole: 'user',
  routes: [],
  emits: [],
  listens: [],
  api: { tables: [], rpc: [], functions: [] },
});
