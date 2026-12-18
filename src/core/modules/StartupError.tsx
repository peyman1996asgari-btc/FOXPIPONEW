import { useTranslation } from 'react-i18next';
import { ErrorState } from '@/shared/ui';
import type { RegistryError } from './registry';

/** Shown instead of a white page when a module manifest is broken. Names the module and the problem code. */
export function StartupError({ error }: { error: RegistryError }) {
  const { t } = useTranslation('common');
  return (
    <ErrorState
      title={t('startup.title')}
      message={`${t('startup.text', { module: error.moduleId })} (${error.code}) ${error.detail}`}
      retryLabel={t('actions.retry')}
    />
  );
}
