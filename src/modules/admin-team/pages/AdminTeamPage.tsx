import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { reportError } from '@/core/errors/report';
import { formatDateTime } from '@/shared/format/date';
import { PageLayout } from '@/shared/layout';
import { Badge, Button, Dialog, EmptyState, ErrorState, Skeleton, TextField } from '@/shared/ui';
import { REASON_MAX, listAdmins, setRestricted } from '../data/team.repository';
import type { TeamMember } from '../data/team.repository';
import styles from './team.module.css';

/** /admin/admin-team (Owner only): restrict an admin or lift the restriction. A restricted admin keeps the account and loses every admin power. */
export default function AdminTeamPage() {
  const { t, i18n } = useTranslation('admin-team');
  const common = useTranslation('common').t;
  const lang = i18n.language === 'en' ? 'en' : 'fa';
  const [members, setMembers] = useState<TeamMember[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [target, setTarget] = useState<TeamMember | null>(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<'done' | 'failed' | null>(null);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      setMembers(await listAdmins());
    } catch (error) {
      reportError(error, { moduleId: 'admin-team', code: 'ADMIN_TEAM_LIST_FAILED' });
      setFailed(true);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  const confirm = async () => {
    if (!target) return;
    setBusy(true);
    setResult(null);
    try {
      await setRestricted(target.user_id, !target.restricted, reason);
      setTarget(null);
      setReason('');
      setResult('done');
      await load();
    } catch (error) {
      reportError(error, { moduleId: 'admin-team', code: 'ADMIN_TEAM_CHANGE_FAILED' });
      setTarget(null);
      setResult('failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <PageLayout title={t('title')}>
      <p className={styles.note}>{t('intro')}</p>
      <p role="status" className={result === 'failed' ? styles.error : styles.success}>
        {result ? t(`result.${result}`) : ''}
      </p>
      {failed ? (
        <ErrorState
          title={common('states.errorTitle')}
          message={t('loadFailed')}
          retryLabel={common('actions.retry')}
          onRetry={() => void load()}
        />
      ) : members === null ? (
        <Skeleton height="72px" />
      ) : members.length === 0 ? (
        <EmptyState title={t('emptyTitle')} description={t('emptyText')} />
      ) : (
        <ul className={styles.list}>
          {members.map((m) => (
            <li key={m.user_id} className={styles.item}>
              <div className={styles.head}>
                <span className={styles.name}>{m.display_name || t('noName')}</span>
                <Badge tone={m.restricted ? 'danger' : 'success'}>
                  {m.restricted ? t('restricted') : t('active')}
                </Badge>
              </div>
              <p className={styles.meta} dir="ltr">
                {m.email_hint ?? ''}
              </p>
              {m.restricted ? (
                <p className={styles.meta}>
                  {m.restricted_at ? `${t('since')}: ${formatDateTime(m.restricted_at, lang) ?? ''}` : ''}
                  {m.reason ? ` · ${t('reason')}: ${m.reason}` : ''}
                </p>
              ) : null}
              <div>
                <Button
                  variant={m.restricted ? 'secondary' : 'destructive'}
                  onClick={() => {
                    setResult(null);
                    setReason('');
                    setTarget(m);
                  }}
                >
                  {m.restricted ? t('lift') : t('restrict')}
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <Dialog
        open={target !== null}
        onClose={() => setTarget(null)}
        title={target?.restricted ? t('liftTitle') : t('restrictTitle')}
        closeLabel={common('actions.close')}
      >
        {target ? (
          <div className={styles.form}>
            <p>{target.restricted ? t('liftText') : t('restrictText')}</p>
            {target.restricted ? null : (
              <TextField
                label={t('reasonLabel')}
                value={reason}
                maxLength={REASON_MAX}
                hint={t('reasonHint')}
                onChange={(e) => setReason(e.target.value)}
              />
            )}
            <div className={styles.actions}>
              <Button
                variant={target.restricted ? 'primary' : 'destructive'}
                loading={busy}
                onClick={() => void confirm()}
              >
                {target.restricted ? t('lift') : t('restrict')}
              </Button>
              <Button variant="ghost" disabled={busy} onClick={() => setTarget(null)}>
                {common('actions.close')}
              </Button>
            </div>
          </div>
        ) : null}
      </Dialog>
    </PageLayout>
  );
}
