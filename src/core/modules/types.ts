import type { ComponentType } from 'react';
import type { EventType } from '@/contracts/events';
import type { Role } from '@/contracts/roles';
import type { IconName } from '@/shared/icons';

export type ModuleKind = 'system' | 'feature';
export type ModuleStatus = 'enabled' | 'disabled' | 'updating';
export type ShellId = 'public' | 'auth' | 'app' | 'admin';
export type WidgetSize = 'sm' | 'md' | 'lg';
export type SlotId =
  | 'topbar.end'
  | 'home.top'
  | 'home.priority'
  | 'home.board'
  | 'app.bottom'
  | 'public.top'
  | 'public.boards'
  | 'public.bottom'
  | 'app.root'
  | 'settings.sections';

/** A text in both languages, as stored in module_state.message. */
export interface Localized {
  fa: string;
  en: string;
}

export type Loader = () => Promise<{ default: ComponentType }>;

export interface ModuleRoute {
  path: string;
  shell: ShellId;
  load: Loader;
  minRole?: Role | null;
}
export interface MenuItem {
  labelKey: string;
  icon: IconName;
  order: number;
  shell: 'app' | 'admin';
}
export interface HomeWidget {
  id: string;
  size: WidgetSize;
  order: number;
  load: Loader;
}
export interface SlotEntry {
  order: number;
  load: Loader;
  /** Where the entry goes on phones: kept in the bar (default) or moved into the shell's menu. */
  compact?: 'bar' | 'menu';
}

export interface ModuleManifest {
  /** Core contract version. Always 1; any other value is a startup error. */
  contract: 1;
  /** Equals the folder name; /^[a-z][a-z0-9-]{1,31}$/. */
  id: string;
  kind: ModuleKind;
  /** semver, for example 0.1.0. */
  version: string;
  /** Always `${id}:name`. */
  nameKey: string;
  /** Status used when module_state has no row for this module. */
  defaultStatus: ModuleStatus;
  /** null means public (no sign-in needed). */
  minRole: Role | null;
  routes: ModuleRoute[];
  menu?: MenuItem;
  /** A second entry for the admin panel, when the module has both app pages and admin pages. */
  adminMenu?: MenuItem;
  widgets?: HomeWidget[];
  slots?: Partial<Record<SlotId, SlotEntry>>;
  emits: EventType[];
  listens: EventType[];
  api: { tables: string[]; rpc: string[]; functions: string[] };
  /** Registers Event Bus listeners. The returned function removes them. */
  activate?: () => () => void;
}

export const defineModule = (m: ModuleManifest): ModuleManifest => m;

/** One row of module_state, in camelCase. */
export interface ModuleStateRow {
  moduleId: string;
  status: ModuleStatus;
  /** Plain text only, at most 280 characters. */
  message: Localized | null;
  /** ISO timestamp of the estimated end of an update. */
  eta: string | null;
}
