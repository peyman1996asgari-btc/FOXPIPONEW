import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { reportError } from '@/core/errors/report';
import { Button, ErrorState, Notice, Panel, Select, Skeleton, Switch } from '@/shared/ui';
import { KINDS, callSender, readPushSettings, savePushSettings } from '../data/push.repository';
import type { PushSettings } from '../data/push.repository';
import styles from './alerts.module.css';

const MINUTES = [5, 10, 15, 30, 60];

/** Admins: switching phone notifications on and choosing what is sent. */
export function PushAdminPanel() {
  const { t } = useTranslation('alerts');
  const common = useTranslation('common').t;
  const [settings, setSettings] = useState<PushSettings | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<'saved' | 'saveFailed' | 'setupFailed' | 'activated' | null>(null);

  const load = useCallback(async () => {
    try {
      setSettings(await readPushSettings());
      setFailed(false);
    } catch (error) {
      reportError(error, { moduleId: 'alerts', code: 'PUSH_LOAD_FAILED' });
      setFailed(true);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  const act = async (
    work: () => Promise<void>,
    done: 'saved' | 'activated',
    failure: 'saveFailed' | 'setupFailed',
  ) => {
    setBusy(true);
    setMessage(null);
    try {
      await work();
      setMessage(done);
    } catch (error) {
      reportError(error, { moduleId: 'alerts', code: 'PUSH_ADMIN_FAILED' });
      setMessage(failure);
    }
    setBusy(false);
  };
  const change = (patch: Partial<PushSettings>) => setSettings((old) => old && { ...old, ...patch });

  return (
    <Panel title={t('push.admin.title')}>
      {failed ? (
        <ErrorState
          title={t('push.admin.noTables')}
          retryLabel={common('actions.retry')}
          onRetry={() => void load()}
        />
      ) : !settings ? (
        <Skeleton height="72px" />
      ) : (
        <div className={styles.stack}>
          {settings.public_key ? null : <Notice tone="warning">{t('push.admin.inactive')}</Notice>}
          <Switch
            label={t('push.admin.enabled')}
            checked={settings.enabled}
            onChange={(e) => change({ enabled: e.target.checked })}
          />
          {KINDS.map((kind) => (
            <Switch
              key={kind}
              label={t(`push.kind.${kind}`)}
              checked={settings[kind]}
              disabled={!settings.enabled}
              onChange={(e) => change({ [kind]: e.target.checked })}
            />
          ))}
          <Select
            label={t('push.admin.minutes')}
            value={String(settings.news_minutes)}
            options={MINUTES.map((m) => ({
              value: String(m),
              label: t('push.admin.minutesValue', { count: m }),
            }))}
            onChange={(e) => change({ news_minutes: Number(e.target.value) })}
          />
          <div className={styles.actions}>
            <Button
              loading={busy}
              onClick={() => void act(() => savePushSettings(settings), 'saved', 'saveFailed')}
            >
              {t('push.admin.save')}
            </Button>
            <Button
              variant="secondary"
              disabled={busy}
              onClick={() =>
                void act(
                  async () => {
                    await callSender('setup');
                    await load();
                  },
                  'activated',
                  'setupFailed',
                )
              }
            >
              {t('push.admin.activate')}
            </Button>
          </div>
          <p role="status" className={message?.endsWith('Failed') ? styles.error : styles.success}>
            {message ? t(`push.admin.${message}`) : ''}
          </p>
        </div>
      )}
    </Panel>
  );
}
