// Plain object until M2 adds defineModule in core/modules/types.
export default {
  contract: 1,
  id: 'sessions',
  kind: 'feature',
  version: '0.1.0',
  nameKey: 'sessions:name',
  defaultStatus: 'disabled',
  minRole: 'user',
  routes: [],
  emits: [],
  listens: [],
  api: { tables: [], rpc: [], functions: [] },
} as const;
