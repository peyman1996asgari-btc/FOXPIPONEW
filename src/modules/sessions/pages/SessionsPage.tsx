import { useTranslation } from 'react-i18next';
import { Panel, Segmented, Select, Switch, TextField } from '@/shared/ui';
import { PageLayout } from '@/shared/layout';
import { Clock } from '../components/Clock';
import { Timeline } from '../components/Timeline';
import { EDUCATION } from '../logic/education';
import { SESSION_IDS } from '../logic/sessions';
import { TIMEZONES, saveSettings } from '../logic/settings';
import type { SessionSettings } from '../logic/settings';
import { clockLabel } from '../logic/time';
import { useSnapshot } from '../logic/useSnapshot';
import styles from '../components/sessions.module.css';

const minutes = (value: string) => Math.min(240, Math.max(0, Math.round(Number(value) || 0)));

export default function SessionsPage() {
  const { t } = useTranslation('sessions');
  const { snapshot, settings } = useSnapshot();
  const { rules, focus, tz } = settings;
  const setRules = (patch: Partial<SessionSettings['rules']>) =>
    saveSettings({ rules: { ...rules, ...patch } });
  const groups = [...new Set(EDUCATION.map((e) => e.group))];

  return (
    <PageLayout title={t('title')}>
      <div className={styles.page}>
        <p className={styles.muted}>{t('subtitle')}</p>
        <Panel tone="sessions">
          <Clock snapshot={snapshot} tz={tz} />
          <Timeline snapshot={snapshot} />
        </Panel>

        <Panel tone="sessions" title={t('behavior')}>
          {snapshot.overlap ? (
            <p>{t(`overlapText.${snapshot.overlap.londonNewYork ? 'ldnny' : 'other'}.${focus}`)}</p>
          ) : null}
          <ul className={styles.cards}>
            {snapshot.sessions.map((s) => (
              <li key={s.id}>
                <h3>
                  {t(`names.${s.id}`)} ({t(s.open ? 'open' : 'closed')})
                </h3>
                <p>
                  {t('hours')}:{' '}
                  <bdi dir="ltr">
                    {clockLabel(s.start, tz)} - {clockLabel(s.end, tz)}
                  </bdi>
                </p>
                <p>{t(`behaviorText.${s.id}.${focus}`)}</p>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel tone="sessions" title={t('settings')}>
          <div className={styles.settings}>
            <Select
              label={t('timezone')}
              value={tz}
              options={TIMEZONES.map((z) => ({ value: z, label: z.replace('_', ' ') }))}
              onChange={(e) => saveSettings({ tz: e.target.value as SessionSettings['tz'] })}
            />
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
        </Panel>

        <Panel tone="education" title={t('learn')}>
          {groups.map((group) => (
            <details key={group}>
              <summary>{t(`edu.groups.${group}`)}</summary>
              <ul>
                {EDUCATION.filter((e) => e.group === group).map((e) => (
                  <li key={e.id}>
                    {t(`edu.items.${e.id}`)}
                    {e.estimate ? ` (${t('estimate')})` : ''}
                  </li>
                ))}
              </ul>
            </details>
          ))}
          <p className={styles.muted}>{t('edu.disclaimer')}</p>
        </Panel>
      </div>
    </PageLayout>
  );
}
