// Fixture modules for tests only. They live outside src/modules so the real registry never sees them.
import { defineModule } from './types';
import type { ModuleManifest, ModuleRoute } from './types';
import { buildRegistry } from './registry';
import type { ModuleRegistry } from './registry';

export const Page = () => <p>fixture-page</p>;
export const Widget = () => <p>fixture-widget</p>;

const load = () => Promise.resolve({ default: Page });
const loadWidget = () => Promise.resolve({ default: Widget });
const route = (shell: ModuleRoute['shell'], path = ''): ModuleRoute => ({ shell, path, load });

export function fixtureModule(id: string, extra: Partial<ModuleManifest> = {}): ModuleManifest {
  return defineModule({
    contract: 1,
    id,
    kind: 'feature',
    version: '0.1.0',
    nameKey: `${id}:name`,
    defaultStatus: 'disabled',
    minRole: 'user',
    routes: [route('app'), route('app', 'new'), route('admin')],
    menu: { labelKey: `${id}:menu`, icon: 'book', order: 10, shell: 'app' },
    widgets: [{ id: `${id}.latest`, size: 'md', order: 10, load: loadWidget }],
    emits: [],
    listens: [],
    api: { tables: [], rpc: [], functions: [] },
    ...extra,
  });
}

export const registryOf = (...modules: ModuleManifest[]): ModuleRegistry =>
  buildRegistry(Object.fromEntries(modules.map((m) => [`/src/modules/${m.id}/manifest.ts`, { default: m }])));
