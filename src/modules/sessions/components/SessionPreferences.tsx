import { useTranslation } from 'react-i18next';
import { Segmented, Switch, TextField } from '@/shared/ui';
import { SESSION_IDS } from '../logic/sessions';
import { saveSettings, useSettings } from '../logic/settings';
import type { SessionSettings } from '../logic/settings';
import styles from './sessions.module.css';

const minutes = (value: string) => Math.min(240, Math.max(0, Math.round(Number(value) || 0)));

/** Market focus, alerts and the personal trading rule. Shown on the sessions page and in Settings. */
export function SessionPreferences() {
  const { t } = useTranslation('sessions');
  const settings = useSettings();
  const { rules, focus } = settings;
  const setRules = (patch: Partial<SessionSettings['rules']>) =>
    saveSettings({ rules: { ...rules, ...patch } });
  return (
    <>
      <div className={styles.settings}>
        <Segmented
          label={t('focus')}
          value={focus}
          options={[
            { value: 'all', label: t('focusAll') },
            { value: 'gold', label: t('focusGold') },
            { value: 'crypto', label: t('focusCrypto') },
          ]}
          onChange={(value) => saveSettings({ focus: value })}
        />
      </div>
      <Switch
        label={t('alerts')}
        hint={t('alertsHint')}
        checked={settings.alerts}
        onChange={(e) => saveSettings({ alerts: e.target.checked })}
      />
      <Switch
        label={t('rulesOn')}
        checked={rules.enabled}
        onChange={(e) => setRules({ enabled: e.target.checked })}
      />
      {rules.enabled ? (
        <>
          <fieldset className={styles.checks}>
            <legend>{t('allowed')}</legend>
            {SESSION_IDS.map((id) => (
              <label key={id}>
                <input
                  type="checkbox"
                  checked={rules.allowed.includes(id)}
                  onChange={(e) =>
                    setRules({
                      allowed: e.target.checked
                        ? [...rules.allowed, id]
                        : rules.allowed.filter((x) => x !== id),
                    })
                  }
                />
                {t(`names.${id}`)}
              </label>
            ))}
          </fieldset>
          <div className={styles.settings}>
            <TextField
              label={t('first')}
              inputMode="numeric"
              value={String(rules.firstMinutes)}
              onChange={(e) => setRules({ firstMinutes: minutes(e.target.value) })}
            />
            <TextField
              label={t('last')}
              inputMode="numeric"
              value={String(rules.lastMinutes)}
              onChange={(e) => setRules({ lastMinutes: minutes(e.target.value) })}
            />
          </div>
        </>
      ) : null}
    </>
  );
}
