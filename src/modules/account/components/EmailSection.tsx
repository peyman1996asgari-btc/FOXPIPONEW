import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { reportError } from '@/core/errors/report';
import { Badge, Button, Skeleton, WidgetCard } from '@/shared/ui';
import { loadAccountInfo } from '../data/account.repository';
import type { AccountInfo } from '../data/account.repository';
import styles from './account.module.css';

/** The sign-in email and whether it is verified, read from the auth service (not from the profile). */
export function EmailSection() {
  const { t } = useTranslation('account');
  const [info, setInfo] = useState<AccountInfo | null>(null);
  const [failed, setFailed] = useState(false);
  const load = useCallback(async () => {
    setFailed(false);
    try {
      setInfo(await loadAccountInfo());
    } catch (error) {
      reportError(error, { moduleId: 'account', code: 'ACCOUNT_INFO_FAILED' });
      setFailed(true);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  return (
    <WidgetCard title={t('email.title')} size="lg">
      {failed ? (
        <div className={styles.form}>
          <p className={styles.error} role="alert">
            {t('email.failed')}
          </p>
          <div className={styles.actions}>
            <Button variant="secondary" onClick={() => void load()}>
              {t('retry')}
            </Button>
          </div>
        </div>
      ) : info === null ? (
        <Skeleton width="60%" />
      ) : (
        <div className={styles.form}>
          <div className={styles.row}>
            <span dir="ltr">{info.email}</span>
            <Badge tone={info.emailConfirmed ? 'success' : 'warning'}>
              {info.emailConfirmed ? t('email.verified') : t('email.unverified')}
            </Badge>
          </div>
          {info.providers.length > 0 ? (
            <p className={styles.note}>
              {t('email.providers', {
                list: info.providers.map((p) => t(`email.provider.${p}`, { defaultValue: p })).join('، '),
              })}
            </p>
          ) : null}
          <p className={styles.note}>{t('email.changeNote')}</p>
        </div>
      )}
    </WidgetCard>
  );
}
