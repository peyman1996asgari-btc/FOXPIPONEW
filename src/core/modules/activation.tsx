import { useEffect } from 'react';
import { reportError } from '@/core/errors/report';
import { rolesOf, useSession } from '@/core/session/store';
import { resolveAccess } from './access';
import { useRegistry } from './context';
import { useModuleStateRows } from './state';

/** Calls `activate()` of every module that is open or in admin preview, and its cleanup when the module closes (architecture 8.4). Renders nothing. */
export function ModuleActivator() {
  const registry = useRegistry();
  const rows = useModuleStateRows();
  const roles = rolesOf(useSession());
  const ids = registry.modules
    .filter((m) => m.activate && resolveAccess(m, rows.get(m.id), roles).kind !== 'blocked')
    .map((m) => m.id)
    .sort()
    .join('|');

  useEffect(() => {
    const stops = (ids ? ids.split('|') : []).flatMap((id) => {
      try {
        const stop = registry.byId.get(id)?.activate?.();
        return stop ? [stop] : [];
      } catch (error) {
        reportError(error, { moduleId: id, code: 'ACTIVATE_FAILED' });
        return [];
      }
    });
    return () => {
      for (const stop of stops) {
        try {
          stop();
        } catch (error) {
          reportError(error, { code: 'DEACTIVATE_FAILED' });
        }
      }
    };
  }, [ids, registry]);

  return null;
}
