import { BrowserRouter } from 'react-router';
import { useTranslation } from 'react-i18next';
import { ErrorBoundary } from '@/core/errors/ErrorBoundary';
import {
  ModuleActivator,
  ModuleStateSync,
  RegistryProvider,
  Slot,
  StartupError,
  registryResult,
} from '@/core/modules';
import { ErrorState } from '@/shared/ui';
import { AppRoutes } from './router';
import { ScrollToTop } from './ScrollToTop';

function RootFallback({ reset }: { reset: () => void }) {
  const { t } = useTranslation('common');
  return (
    <ErrorState
      title={t('states.errorTitle')}
      retryLabel={t('actions.retry')}
      onRetry={() => {
        reset();
        window.location.reload();
      }}
    />
  );
}

export function App() {
  // A broken module manifest stops startup with a clear message naming the module, not a white page.
  if (!registryResult.ok) return <StartupError error={registryResult.error} />;
  return (
    <ErrorBoundary scope="root" fallback={(reset) => <RootFallback reset={reset} />}>
      <RegistryProvider registry={registryResult.registry}>
        <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '')}>
          <ScrollToTop />
          <ModuleStateSync />
          <ModuleActivator />
          <Slot id="app.root" />
          <AppRoutes />
        </BrowserRouter>
      </RegistryProvider>
    </ErrorBoundary>
  );
}
