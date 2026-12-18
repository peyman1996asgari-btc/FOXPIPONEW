import { Suspense, lazy } from 'react';
import type { ComponentType, LazyExoticComponent } from 'react';
import { useTranslation } from 'react-i18next';
import { ErrorBoundary } from '@/core/errors/ErrorBoundary';
import { ErrorState, Skeleton, WidgetCard } from '@/shared/ui';
import type { HomeWidgetEntry } from './selectors';
import type { Loader } from './types';

const cache = new WeakMap<Loader, LazyExoticComponent<ComponentType>>();
const lazyOf = (load: Loader) => {
  let c = cache.get(load);
  if (!c) cache.set(load, (c = lazy(load)));
  return c;
};

/** One dashboard card. The real widget sits in its own ErrorBoundary; an updating module shows the replacement card. */
export function WidgetEntry({ entry }: { entry: HomeWidgetEntry }) {
  const { t } = useTranslation();
  const title = t(entry.module.nameKey);
  if (entry.kind === 'updating')
    return (
      <WidgetCard title={title} size={entry.widget.size}>
        <p>{t('status.updating', { ns: 'common' })}</p>
      </WidgetCard>
    );
  const Widget = lazyOf(entry.widget.load);
  return (
    <ErrorBoundary
      scope="module"
      moduleId={entry.module.id}
      fallback={(reset) => (
        <WidgetCard title={title} size={entry.widget.size}>
          <ErrorState
            title={t('states.errorTitle', { ns: 'common' })}
            retryLabel={t('actions.retry', { ns: 'common' })}
            onRetry={reset}
          />
        </WidgetCard>
      )}
    >
      <Suspense
        fallback={
          <WidgetCard title={title} size={entry.widget.size}>
            <Skeleton width="70%" />
          </WidgetCard>
        }
      >
        <Widget />
      </Suspense>
    </ErrorBoundary>
  );
}
