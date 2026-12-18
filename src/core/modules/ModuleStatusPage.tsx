import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon } from '@/shared/icons';
import { PageLayout } from '@/shared/layout';
import { Button, ButtonLink } from '@/shared/ui';
import { formatDateTime } from '@/shared/format/date';
import type { FormatLocale } from '@/shared/format/date';
import { STATUS_POLL_MS, moduleStateStore, startPolling } from './state';
import type { Localized, ModuleManifest } from './types';
import styles from './ModuleStatusPage.module.css';

const MAX_MESSAGE_LENGTH = 280;

export interface ModuleStatusPageProps {
  module: ModuleManifest;
  reason: 'disabled' | 'updating';
  /** Admin's custom message. Shown as plain text only. */
  message?: Localized;
  eta?: string;
}

/** What a person sees instead of a module that is disabled or updating: never a 404 (architecture 9.2). */
export function ModuleStatusPage({ module, reason, message, eta }: ModuleStatusPageProps) {
  const { t, i18n } = useTranslation();
  const locale: FormatLocale = i18n.language === 'en' ? 'en' : 'fa';

  // The page asks for the states again every 60 seconds. When the module turns enabled, ModuleGate swaps this page for the module.
  useEffect(() => startPolling(() => void moduleStateStore.refresh(), STATUS_POLL_MS), []);

  const custom = message?.[locale]?.trim().slice(0, MAX_MESSAGE_LENGTH);
  const text = custom || t(`moduleStatus.${reason}.text`, { ns: 'common' });
  const etaText = eta ? formatDateTime(eta, locale) : null;

  return (
    <PageLayout title={t(module.nameKey)}>
      <div className={styles.wrap} role="status">
        <span className={styles.icon}>
          <Icon name="modules" size={40} />
        </span>
        <p>
          <strong>{t(`moduleStatus.${reason}.title`, { ns: 'common' })}</strong>
        </p>
        <p>{text}</p>
        {etaText ? (
          <p className={styles.eta}>{t('moduleStatus.eta', { ns: 'common', time: etaText })}</p>
        ) : null}
        <div className={styles.actions}>
          <ButtonLink to="/app" variant="secondary">
            {t('actions.backHome', { ns: 'common' })}
          </ButtonLink>
          {reason === 'updating' ? (
            <Button variant="ghost" onClick={() => void moduleStateStore.refresh()}>
              {t('moduleStatus.recheck', { ns: 'common' })}
            </Button>
          ) : null}
        </div>
      </div>
    </PageLayout>
  );
}
