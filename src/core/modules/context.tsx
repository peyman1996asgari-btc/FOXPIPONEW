import { createContext, useContext } from 'react';
import type { ReactNode } from 'react';
import { registryResult } from './registry';
import type { ModuleRegistry } from './registry';

const EMPTY: ModuleRegistry = { modules: [], byId: new Map() };
const RegistryContext = createContext<ModuleRegistry>(registryResult.ok ? registryResult.registry : EMPTY);

/** Supplies a registry. The default is the real one; tests pass a fixture registry. */
export function RegistryProvider({ registry, children }: { registry: ModuleRegistry; children: ReactNode }) {
  return <RegistryContext.Provider value={registry}>{children}</RegistryContext.Provider>;
}

export const useRegistry = (): ModuleRegistry => useContext(RegistryContext);
