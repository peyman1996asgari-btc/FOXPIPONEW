import { isEventType } from '@/contracts/events';
import type { ModuleManifest, ModuleRoute, ShellId } from './types';

export type RegistryErrorCode =
  | 'UNSUPPORTED_CONTRACT'
  | 'ID_MISMATCH'
  | 'INVALID_ID'
  | 'INVALID_KIND'
  | 'INVALID_VERSION'
  | 'INVALID_NAME_KEY'
  | 'INVALID_ROUTE_PATH'
  | 'AUTH_SHELL_RESERVED'
  | 'RESERVED_PATH'
  | 'DUPLICATE_URL'
  | 'UNKNOWN_EVENT';

/** A broken manifest. It stops startup with the module name, instead of a white page. */
export class RegistryError extends Error {
  constructor(
    public readonly moduleId: string,
    public readonly code: RegistryErrorCode,
    public readonly detail: string,
  ) {
    super(`[registry] ${moduleId}: ${code} - ${detail}`);
  }
}

export interface ModuleRegistry {
  modules: ModuleManifest[];
  byId: ReadonlyMap<string, ModuleManifest>;
}

export interface FlatRoute {
  module: ModuleManifest;
  route: ModuleRoute;
  /** Final URL, for example /app/journal/new. */
  url: string;
  /** Path relative to the shell route that holds it ("" = the shell's index for auth). */
  relativePath: string;
}

const ID_PATTERN = /^[a-z][a-z0-9-]{1,31}$/;
const SEMVER = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/;
const ROUTE_PATH = /^(?:[A-Za-z0-9_:-]+(?:\/[A-Za-z0-9_:-]+)*)?$/;
const RESERVED_FIRST_SEGMENTS = ['auth', 'app', 'admin'];

/** Final URL of a route (architecture 8.2). public: /{id}/{path}, auth: /auth/{path}, app and admin: /{shell}/{id}/{path}. */
export function routeUrl(id: string, shell: ShellId, path: string): string {
  const tail = path ? `/${path}` : '';
  if (shell === 'auth') return `/auth${tail}`;
  if (shell === 'public') return `/${id}${tail}`;
  return `/${shell}/${id}${tail}`;
}

/** Path of a route relative to its shell's route element. */
export function relativeRoutePath(id: string, shell: ShellId, path: string): string {
  const tail = path ? `/${path}` : '';
  if (shell === 'auth') return path;
  return `${id}${tail}`;
}

/** Two URLs clash when they differ only in the names of their parameters (":id" and ":entryId"). */
const urlShape = (url: string): string => url.replace(/:[^/]+/g, ':');

function validate(folder: string, m: ModuleManifest): void {
  const fail = (code: RegistryErrorCode, detail: string): never => {
    throw new RegistryError(m.id || folder, code, detail);
  };
  if ((m.contract as number) !== 1)
    fail('UNSUPPORTED_CONTRACT', `contract must be 1, got ${String(m.contract)}`);
  if (m.id !== folder) fail('ID_MISMATCH', `id "${m.id}" is not the folder name "${folder}"`);
  if (!ID_PATTERN.test(m.id)) fail('INVALID_ID', `"${m.id}" must match ${String(ID_PATTERN)}`);
  if (m.kind !== 'system' && m.kind !== 'feature') fail('INVALID_KIND', `kind must be system or feature`);
  if (!SEMVER.test(m.version)) fail('INVALID_VERSION', `"${m.version}" is not semver`);
  if (m.nameKey !== `${m.id}:name`) fail('INVALID_NAME_KEY', `nameKey must be "${m.id}:name"`);
  for (const type of [...m.emits, ...m.listens])
    if (!isEventType(type)) fail('UNKNOWN_EVENT', `"${String(type)}" is not in contracts/events.ts`);
  for (const r of m.routes) {
    if (!ROUTE_PATH.test(r.path)) fail('INVALID_ROUTE_PATH', `"${r.path}" is not a valid relative path`);
    if (r.shell === 'auth' && m.id !== 'auth')
      fail('AUTH_SHELL_RESERVED', 'only the auth module may add auth routes');
    if (r.shell === 'public' && RESERVED_FIRST_SEGMENTS.includes(m.id))
      fail('RESERVED_PATH', `"/${m.id}" belongs to a shell`);
  }
}

/** Builds the registry from `{ "/src/modules/<folder>/manifest.ts": { default: manifest } }`. Throws RegistryError on the first problem. */
export function buildRegistry(files: Record<string, { default: ModuleManifest }>): ModuleRegistry {
  const modules: ModuleManifest[] = [];
  const seenUrls = new Map<string, string>();
  const entries = Object.entries(files).sort(([a], [b]) => a.localeCompare(b));
  for (const [path, mod] of entries) {
    const folder = path.split('/')[3] ?? path;
    const m = mod.default;
    validate(folder, m);
    for (const r of m.routes) {
      const url = routeUrl(m.id, r.shell, r.path);
      const shape = urlShape(url);
      const owner = seenUrls.get(shape);
      if (owner) throw new RegistryError(m.id, 'DUPLICATE_URL', `${url} is already used by "${owner}"`);
      seenUrls.set(shape, m.id);
    }
    modules.push(m);
  }
  return { modules, byId: new Map(modules.map((m) => [m.id, m])) };
}

export type RegistryResult = { ok: true; registry: ModuleRegistry } | { ok: false; error: RegistryError };

export function tryBuildRegistry(files: Record<string, { default: ModuleManifest }>): RegistryResult {
  try {
    return { ok: true, registry: buildRegistry(files) };
  } catch (error) {
    if (error instanceof RegistryError) return { ok: false, error };
    throw error;
  }
}

/** Every route of every module with its final URL and relative path. */
export function flattenRoutes(registry: ModuleRegistry): FlatRoute[] {
  return registry.modules.flatMap((module) =>
    module.routes.map((route) => ({
      module,
      route,
      url: routeUrl(module.id, route.shell, route.path),
      relativePath: relativeRoutePath(module.id, route.shell, route.path),
    })),
  );
}

// A removed module is a removed folder; no other file may name it.
const files = import.meta.glob<{ default: ModuleManifest }>('/src/modules/*/manifest.ts', { eager: true });

export const registryResult: RegistryResult = tryBuildRegistry(files);
