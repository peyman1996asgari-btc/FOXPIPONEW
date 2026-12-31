import { useTranslation } from 'react-i18next';
import { useSiteSettings } from '@/core/site/settings';
import { FocusChip } from '@/shared/market/FocusChip';
import { Select, Switch, TextField } from '@/shared/ui';
import { SESSION_IDS } from '../logic/sessions';
import { saveSettings, useSettings } from '../logic/settings';
import type { SessionSettings } from '../logic/settings';
import { useDesigns } from './designs';
import styles from './sessions.module.css';

const minutes = (value: string) => Math.min(240, Math.max(0, Math.round(Number(value) || 0)));
const toggle = <T,>(list: T[], item: T, on: boolean): T[] =>
  on ? [...list.filter((x) => x !== item), item] : list.filter((x) => x !== item);

/** Designs, market focus, alerts and the personal trading rule. Behind the gear and in Settings. */
export function SessionPreferences() {
  const { t } = useTranslation('sessions');
  const settings = useSettings();
  const { config } = useSiteSettings();
  const designs = useDesigns();
  const { rules } = settings;
  const setRules = (patch: Partial<SessionSettings['rules']>) =>
    saveSettings({ rules: { ...rules, ...patch } });
  return (
    <div className={styles.preferences}>
      <div>
        <FocusChip />
      </div>
      <div className={styles.settings}>
        <Select
          label={t('clockDesign')}
          value={designs.clock}
          options={config.clocks.map((id) => ({ value: id, label: t(`clocks.${id}`) }))}
          onChange={(e) => saveSettings({ clock: e.target.value as SessionSettings['clock'] })}
        />
        <Select
          label={t('timelineDesign')}
          value={designs.timeline}
          options={config.timelines.map((id) => ({ value: id, label: t(`timelines.${id}`) }))}
          onChange={(e) => saveSettings({ timeline: e.target.value as SessionSettings['timeline'] })}
        />
      </div>
      <Switch
        label={t('alerts')}
        hint={t('alertsHint')}
        checked={settings.alerts}
        onChange={(e) => saveSettings({ alerts: e.target.checked })}
      />
      <fieldset className={styles.checks}>
        <legend>{t('news.notifyLevels')}</legend>
        {[3, 2, 1].map((level) => (
          <label key={level}>
            <input
              type="checkbox"
              checked={settings.news.includes(level)}
              onChange={(e) => saveSettings({ news: toggle(settings.news, level, e.target.checked) })}
            />
            {t(`news.level.${level}`)}
          </label>
        ))}
      </fieldset>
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
                  onChange={(e) => setRules({ allowed: toggle(rules.allowed, id, e.target.checked) })}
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
            <TextField
              label={t('newsAvoid')}
              inputMode="numeric"
              value={String(rules.newsMinutes)}
              onChange={(e) => setRules({ newsMinutes: minutes(e.target.value) })}
            />
          </div>
        </>
      ) : null}
    </div>
  );
}
