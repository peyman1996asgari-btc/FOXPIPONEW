import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { reportError } from '@/core/errors/report';
import { Button, Select, Switch, WidgetCard } from '@/shared/ui';
import { savePrefs, useAlertsState } from '../alerts.store';
import { SOUND_MODES, soundFor } from '../data/alerts.schemas';
import type { SoundMode } from '../data/alerts.schemas';
import { armSound, playChime } from '../lib/sound';
import { SOUND_IDS } from '../lib/sounds';
import type { SoundId } from '../lib/sounds';
import { PushCard } from './PushCard';
import styles from './alerts.module.css';

/** Alert settings for the settings page (slot settings.sections). Sound is off by default and never plays before the person touches the page. */
export default function AlertSettingsCard() {
  const { t } = useTranslation('alerts');
  const { prefs } = useAlertsState();
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<'saved' | 'failed' | null>(null);
  const [previewFailed, setPreviewFailed] = useState(false);

  const preview = (sound: SoundId) => {
    armSound();
    setPreviewFailed(!playChime('info', { force: true, sound }));
  };

  const save = async (next: typeof prefs) => {
    setSaving(true);
    setMessage(null);
    try {
      await savePrefs(next);
      setMessage('saved');
    } catch (error) {
      reportError(error, { moduleId: 'alerts', code: 'ALERT_PREFS_SAVE_FAILED' });
      setMessage('failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <PushCard />
      <WidgetCard title={t('settings.title')} size="lg">
        <div className={styles.stack}>
          <Select
            label={t('settings.sound')}
            hint={t('settings.soundHint')}
            value={prefs.sound}
            disabled={saving}
            options={SOUND_MODES.map((m) => ({ value: m, label: t(`settings.soundModes.${m}`) }))}
            onChange={(e) => void save({ ...prefs, sound: e.target.value as SoundMode })}
          />
          {(['general', 'normal', 'important'] as const).map((kind) => (
            <div key={kind} className={styles.soundRow}>
              <Select
                label={t(`settings.soundFor.${kind}`)}
                value={prefs[kind] ?? (kind === 'general' ? 'chime' : '')}
                disabled={saving}
                options={[
                  ...(kind === 'general' ? [] : [{ value: '', label: t('settings.sameAsGeneral') }]),
                  ...SOUND_IDS.map((id) => ({ value: id, label: t(`settings.sounds.${id}`) })),
                ]}
                onChange={(e) => {
                  const picked = (e.target.value || undefined) as SoundId | undefined;
                  preview(
                    picked ??
                      soundFor({ ...prefs, [kind]: undefined }, kind === 'important' ? 'critical' : 'info'),
                  );
                  void save({ ...prefs, [kind]: picked });
                }}
              />
              <Button
                variant="secondary"
                onClick={() => preview(soundFor(prefs, kind === 'important' ? 'critical' : 'info'))}
                aria-label={`${t('settings.preview')}: ${t(`settings.soundFor.${kind}`)}`}
              >
                {t('settings.preview')}
              </Button>
            </div>
          ))}
          {previewFailed ? (
            <p className={styles.error} role="alert">
              {t('settings.previewFailed')}
            </p>
          ) : null}
          <Switch
            label={t('settings.badge')}
            hint={t('settings.badgeHint')}
            checked={prefs.badge}
            disabled={saving}
            onChange={(e) => void save({ ...prefs, badge: e.target.checked })}
          />
          <p role="status" className={message === 'failed' ? styles.error : styles.success}>
            {message ? t(`settings.${message}`) : ''}
          </p>
        </div>
      </WidgetCard>
    </>
  );
}
