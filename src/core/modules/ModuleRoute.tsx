import { Suspense, lazy } from 'react';
import type { LazyExoticComponent, ComponentType } from 'react';
import { useTranslation } from 'react-i18next';
import { ErrorBoundary } from '@/core/errors/ErrorBoundary';
import { RequireRole } from '@/core/session/guards';
import { ErrorState, Skeleton } from '@/shared/ui';
import { ModuleGate } from './ModuleGate';
import { effectiveMinRole } from './selectors';
import type { ModuleManifest, ModuleRoute as ModuleRouteDef } from './types';

const lazyCache = new WeakMap<ModuleRouteDef, LazyExoticComponent<ComponentType>>();

function lazyOf(route: ModuleRouteDef): LazyExoticComponent<ComponentType> {
  let component = lazyCache.get(route);
  if (!component) {
    component = lazy(route.load);
    lazyCache.set(route, component);
  }
  return component;
}

/** One module page with the guard order of architecture 9.4: role, ModuleGate, then the page inside the module's own ErrorBoundary. */
export function ModuleRouteElement({ module, route }: { module: ModuleManifest; route: ModuleRouteDef }) {
  const { t } = useTranslation();
  const Page = lazyOf(route);
  return (
    <RequireRole role={effectiveMinRole(module, route.shell, route)}>
      <ModuleGate module={module}>
        <ErrorBoundary
          scope="module"
          moduleId={module.id}
          fallback={(reset) => (
            <ErrorState
              title={t('states.errorTitle', { ns: 'common' })}
              message={t('states.moduleError', { ns: 'common', module: t(module.nameKey) })}
              retryLabel={t('actions.retry', { ns: 'common' })}
              onRetry={reset}
            />
          )}
        >
          <Suspense fallback={<Skeleton width="60%" height="1.5em" />}>
            <Page />
          </Suspense>
        </ErrorBoundary>
      </ModuleGate>
    </RequireRole>
  );
}
