import type { Role } from '@/contracts/roles';
import type { Localized, ModuleManifest, ModuleStateRow } from './types';

export type ModuleAccess =
  | { kind: 'open' }
  | { kind: 'preview'; reason: 'disabled' | 'updating' }
  | { kind: 'blocked'; reason: 'disabled' | 'updating'; message?: Localized; eta?: string };

/** Decides what a person with `roles` gets from a module (architecture 9.4). System modules are always open. */
export function resolveAccess(
  m: ModuleManifest,
  row: ModuleStateRow | undefined,
  roles: Role[],
): ModuleAccess {
  if (m.kind === 'system') return { kind: 'open' };
  const status = row?.status ?? m.defaultStatus;
  if (status === 'enabled') return { kind: 'open' };
  if (roles.includes('admin') || roles.includes('owner')) return { kind: 'preview', reason: status };
  return { kind: 'blocked', reason: status, message: row?.message ?? undefined, eta: row?.eta ?? undefined };
}
