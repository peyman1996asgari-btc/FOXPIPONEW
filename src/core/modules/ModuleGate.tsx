import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Skeleton } from '@/shared/ui';
import { ModuleStatusPage } from './ModuleStatusPage';
import { useModuleStatePhase } from './state';
import { useModuleAccess } from './hooks';
import type { ModuleManifest } from './types';
import styles from './ModuleStatusPage.module.css';

/** Guard step 4: lets the module through, shows the admin preview banner, or replaces the module with its status page. */
export function ModuleGate({ module, children }: { module: ModuleManifest; children: ReactNode }) {
  const { t } = useTranslation('common');
  const access = useModuleAccess(module);
  const phase = useModuleStatePhase();
  // Until the first load ends, a feature module's real status is unknown; showing "disabled" for a moment would be wrong.
  if (phase === 'loading' && module.kind === 'feature') return <Skeleton width="60%" height="1.5em" />;
  if (access.kind === 'blocked')
    return (
      <ModuleStatusPage module={module} reason={access.reason} message={access.message} eta={access.eta} />
    );
  if (access.kind === 'preview')
    return (
      <>
        <p className={styles.banner} role="note">
          {t('moduleStatus.previewBanner', { status: t(`status.${access.reason}`) })}
        </p>
        {children}
      </>
    );
  return <>{children}</>;
}
