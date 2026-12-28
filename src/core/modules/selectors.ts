import type { Role } from '@/contracts/roles';
import type { SessionState } from '@/core/session/store';
import { hasRole, rolesOf } from '@/core/session/store';
import { resolveAccess } from './access';
import type { ModuleRegistry } from './registry';
import type {
  HomeWidget,
  ModuleManifest,
  ModuleRoute,
  ModuleStateRow,
  ShellId,
  SlotEntry,
  SlotId,
} from './types';

/** What the selectors need to know about the current person and the module states. */
export interface AccessContext {
  rows: ReadonlyMap<string, ModuleStateRow>;
  session: SessionState;
}

const RANK: Record<Role, number> = { user: 1, admin: 2, owner: 3 };

/** The role a route really needs: the route's own value, or the module's; the admin shell never needs less than admin. */
export function effectiveMinRole(m: ModuleManifest, shell: ShellId, route?: ModuleRoute): Role | null {
  const declared = route?.minRole !== undefined ? route.minRole : m.minRole;
  if (shell !== 'admin') return declared;
  return declared === null || RANK[declared] < RANK.admin ? 'admin' : declared;
}

export interface MenuEntry {
  id: string;
  to: string;
  labelKey: string;
  icon: NonNullable<ModuleManifest['menu']>['icon'];
  order: number;
  /** Shown next to the label when the module is not simply enabled. */
  badge?: 'updating' | 'disabled';
}

/** Menu of one shell (table 9.1). People: enabled normal, updating with badge, disabled hidden. Admins: all shown, with a badge when not enabled. */
export function menuFor(registry: ModuleRegistry, shell: 'app' | 'admin', ctx: AccessContext): MenuEntry[] {
  const entries: MenuEntry[] = [];
  for (const m of registry.modules) {
    const menu = [m.menu, m.adminMenu].find((e) => e?.shell === shell);
    if (!menu) continue;
    if (!hasRole(ctx.session, effectiveMinRole(m, shell))) continue;
    const access = resolveAccess(m, ctx.rows.get(m.id), rolesOf(ctx.session));
    if (access.kind === 'blocked' && access.reason === 'disabled') continue;
    entries.push({
      id: m.id,
      to: `/${shell}/${m.id}`,
      labelKey: menu.labelKey,
      icon: menu.icon,
      order: menu.order,
      badge: access.kind === 'open' ? undefined : access.reason,
    });
  }
  return entries.sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
}

export interface HomeWidgetEntry {
  key: string;
  module: ModuleManifest;
  widget: HomeWidget;
  /** widget: the real card. updating: the replacement card with the module title. */
  kind: 'widget' | 'updating';
}

/** Home page cards (table 9.1). Disabled modules show nothing to people; updating modules show a replacement card; admins always get the real card. */
export function homeWidgetsFor(registry: ModuleRegistry, ctx: AccessContext): HomeWidgetEntry[] {
  const entries: HomeWidgetEntry[] = [];
  for (const m of registry.modules) {
    if (!m.widgets?.length) continue;
    if (!hasRole(ctx.session, effectiveMinRole(m, 'app'))) continue;
    const access = resolveAccess(m, ctx.rows.get(m.id), rolesOf(ctx.session));
    if (access.kind === 'blocked' && access.reason === 'disabled') continue;
    for (const widget of m.widgets)
      entries.push({
        key: widget.id,
        module: m,
        widget,
        kind: access.kind === 'blocked' ? 'updating' : 'widget',
      });
  }
  return entries.sort((a, b) => a.widget.order - b.widget.order || a.key.localeCompare(b.key));
}

/** Contents of a top-bar or home slot. Hidden whenever the module is blocked for this person. */
export function slotEntriesFor(
  registry: ModuleRegistry,
  slot: SlotId,
  ctx: AccessContext,
): { moduleId: string; entry: SlotEntry }[] {
  const out: { moduleId: string; entry: SlotEntry }[] = [];
  for (const m of registry.modules) {
    const entry = m.slots?.[slot];
    if (!entry) continue;
    if (resolveAccess(m, ctx.rows.get(m.id), rolesOf(ctx.session)).kind === 'blocked') continue;
    out.push({ moduleId: m.id, entry });
  }
  return out.sort((a, b) => a.entry.order - b.entry.order || a.moduleId.localeCompare(b.moduleId));
}
