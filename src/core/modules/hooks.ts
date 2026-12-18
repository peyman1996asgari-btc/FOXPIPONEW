import { useSession } from '@/core/session/store';
import { rolesOf } from '@/core/session/store';
import { resolveAccess } from './access';
import type { ModuleAccess } from './access';
import { useRegistry } from './context';
import { homeWidgetsFor, menuFor, slotEntriesFor } from './selectors';
import type { AccessContext, HomeWidgetEntry, MenuEntry } from './selectors';
import { useModuleStateRows } from './state';
import type { ModuleManifest, SlotId } from './types';

function useAccessContext(): AccessContext {
  return { rows: useModuleStateRows(), session: useSession() };
}

export const useMenu = (shell: 'app' | 'admin'): MenuEntry[] =>
  menuFor(useRegistry(), shell, useAccessContext());
export const useHomeWidgets = (): HomeWidgetEntry[] => homeWidgetsFor(useRegistry(), useAccessContext());
export const useSlotEntries = (slot: SlotId) => slotEntriesFor(useRegistry(), slot, useAccessContext());

export function useModuleAccess(m: ModuleManifest): ModuleAccess {
  const rows = useModuleStateRows();
  const session = useSession();
  return resolveAccess(m, rows.get(m.id), rolesOf(session));
}
