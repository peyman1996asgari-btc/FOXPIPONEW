import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { reportError } from '@/core/errors/report';
import { install, isInstalled, useCanInstall } from '@/shared/pwa/install';
import { currentSubscription, pushSupported, subscribeDevice, unsubscribeDevice } from '@/shared/pwa/push';
import { Button, Notice, Switch, WidgetCard } from '@/shared/ui';
import {
  KINDS,
  addDevice,
  callSender,
  readDevice,
  readPushSettings,
  removeDevice,
  saveDevice,
} from '../data/push.repository';
import type { DeviceChoice, PushSettings } from '../data/push.repository';
import styles from './alerts.module.css';

type State =
  | { phase: 'loading' | 'unavailable' }
  | { phase: 'ready'; settings: PushSettings; endpoint: string | null; choice: DeviceChoice | null };

/** Installing the app and the notifications of this device. */
export function PushCard() {
  const { t, i18n } = useTranslation('alerts');
  const canInstall = useCanInstall();
  const [state, setState] = useState<State>({ phase: 'loading' });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<'denied' | 'failed' | 'testSent' | null>(null);
  const supported = pushSupported();
  const installed = isInstalled();

  const load = useCallback(async () => {
    try {
      const settings = await readPushSettings();
      const device = await currentSubscription();
      const choice = device ? await readDevice(device.endpoint) : null;
      setState({ phase: 'ready', settings, endpoint: choice ? device!.endpoint : null, choice });
    } catch (error) {
      reportError(error, { moduleId: 'alerts', code: 'PUSH_LOAD_FAILED' });
      setState({ phase: 'unavailable' });
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  const act = async (work: () => Promise<void>) => {
    setBusy(true);
    setMessage(null);
    try {
      await work();
    } catch (error) {
      reportError(error, { moduleId: 'alerts', code: 'PUSH_ACTION_FAILED' });
      setMessage('failed');
    }
    setBusy(false);
  };

  const turnOn = (publicKey: string) =>
    act(async () => {
      const device = await subscribeDevice(publicKey);
      if (!device) return setMessage('denied');
      await addDevice(device, i18n.language === 'en' ? 'en' : 'fa');
      await load();
    });
  const turnOff = (endpoint: string) =>
    act(async () => {
      await removeDevice(endpoint);
      await unsubscribeDevice();
      await load();
    });

  const ready = state.phase === 'ready' ? state : null;
  const open = ready?.settings.enabled && ready.settings.public_key;

  return (
    <WidgetCard title={t('push.title')} size="lg">
      <div className={styles.stack}>
        {installed ? (
          <p>{t('push.installed')}</p>
        ) : canInstall ? (
          <Button variant="brand" onClick={() => void install()}>
            {t('push.install')}
          </Button>
        ) : (
          <p>{t('push.installHelp')}</p>
        )}
        {!supported ? (
          <Notice tone="info">{t('push.unsupported')}</Notice>
        ) : state.phase === 'unavailable' || (ready && !open) ? (
          <Notice tone="info">{t('push.notReady')}</Notice>
        ) : ready ? (
          <>
            <Switch
              label={t('push.device')}
              hint={t('push.deviceHint')}
              checked={ready.endpoint !== null}
              disabled={busy}
              onChange={(e) =>
                void (e.target.checked ? turnOn(ready.settings.public_key) : turnOff(ready.endpoint!))
              }
            />
            {ready.endpoint && ready.choice ? (
              <>
                {KINDS.filter((kind) => ready.settings[kind]).map((kind) => (
                  <Switch
                    key={kind}
                    label={t(`push.kind.${kind}`)}
                    checked={ready.choice![kind]}
                    disabled={busy}
                    onChange={(e) =>
                      void act(async () => {
                        await saveDevice(ready.endpoint!, { ...ready.choice!, [kind]: e.target.checked });
                        await load();
                      })
                    }
                  />
                ))}
                <Button
                  variant="secondary"
                  loading={busy}
                  onClick={() =>
                    void act(async () => {
                      await callSender('test');
                      setMessage('testSent');
                    })
                  }
                >
                  {t('push.test')}
                </Button>
              </>
            ) : null}
          </>
        ) : null}
        {message ? (
          <p role="status" className={message === 'testSent' ? styles.success : styles.error}>
            {t(`push.${message}`)}
          </p>
        ) : null}
      </div>
    </WidgetCard>
  );
}
