import { defineModule } from '@/core/modules/types';
import { startRecording } from './data/record';

export default defineModule({
  contract: 1,
  id: 'journal',
  kind: 'feature',
  version: '0.4.0',
  nameKey: 'journal:name',
  defaultStatus: 'disabled',
  minRole: 'user',
  routes: [
    { path: '', shell: 'app', load: () => import('./pages/JournalListPage') },
    { path: 'new', shell: 'app', load: () => import('./pages/JournalEditPage') },
    { path: ':id', shell: 'app', load: () => import('./pages/JournalEditPage') },
  ],
  menu: { labelKey: 'journal:menu', icon: 'book', order: 20, shell: 'app' },
  widgets: [{ id: 'journal.latest', size: 'md', order: 20, load: () => import('./widgets/LatestEntries') }],
  slots: { 'settings.sections': { order: 40, load: () => import('./components/SettingsSection') } },
  emits: ['journal.entry.created', 'alert.requested'],
  listens: ['trade.closed'],
  activate: startRecording,
  api: { tables: ['journal_entries'], rpc: [], functions: [] },
});
