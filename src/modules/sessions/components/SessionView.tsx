import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSiteSettings } from '@/core/site/settings';
import { useDeviceSkew } from '@/shared/time/clock';
import { Notice, Segmented, Select } from '@/shared/ui';
import { newYorkPhase } from '../logic/sessions';
import { TIMEZONES, saveSettings, useSettings } from '../logic/settings';
import type { SessionSettings } from '../logic/settings';
import type { Snapshot } from '../logic/sessions';
import { clockLabel, gmtLabel } from '../logic/time';
import { ClassicDial } from './ClassicDial';
import { Clock } from './Clock';
import { Timeline } from './Timeline';
import styles from './classic.module.css';

export const zoneName = (tz: string): string => (tz.split('/').pop() ?? tz).replace('_', ' ');

/** The time zone of the clock, right under it. */
export function ZonePicker({ now }: { now: number }) {
  const { t } = useTranslation('sessions');
  const { tz } = useSettings();
  return (
    <div className={styles.zone}>
      <p>
        <bdi dir="ltr">{clockLabel(now, tz, true)}</bdi>
        <small dir="ltr">{gmtLabel(tz, now)}</small>
      </p>
      <Select
        label={t('timezone')}
        value={tz}
        options={TIMEZONES.map((z) => ({ value: z, label: zoneName(z) }))}
        onChange={(e) => saveSettings({ tz: e.target.value as SessionSettings['tz'] })}
      />
    </div>
  );
}

/** Said only when the device clock is wrong by more than a minute: the times shown here stay correct. */
function SkewNotice() {
  const { t } = useTranslation('sessions');
  const skew = useDeviceSkew();
  const minutes = Math.round(Math.abs(skew) / 60_000);
  if (minutes < 1) return null;
  return <Notice tone="info">{t(skew > 0 ? 'deviceAhead' : 'deviceBehind', { minutes })}</Notice>;
}

/** The clock in the look the admins chose: the classic analog dial (with its timeline) or the digital one. */
export function SessionView({ snapshot, tz }: { snapshot: Snapshot; tz: string }) {
  const { t } = useTranslation('sessions');
  const { clockStyle } = useSiteSettings();
  const [tab, setTab] = useState<'clock' | 'timeline'>('clock');
  const phase = newYorkPhase(snapshot);
  const { rule, active } = snapshot;

  if (clockStyle === 'modern')
    return (
      <div className={styles.view}>
        <Clock snapshot={snapshot} tz={tz} />
        <Timeline snapshot={snapshot} />
        <ZonePicker now={snapshot.now} />
        <SkewNotice />
      </div>
    );
  return (
    <div className={styles.view}>
      <p className={styles.headline}>
        {active.length ? active.map((id) => t(`names.${id}`)).join('، ') : t('weekend')}
      </p>
      <Segmented
        label={t('viewAs')}
        value={tab}
        options={[
          { value: 'clock', label: t('tabClock') },
          { value: 'timeline', label: t('tabTimeline') },
        ]}
        onChange={setTab}
      />
      {tab === 'clock' ? <ClassicDial snapshot={snapshot} tz={tz} /> : <Timeline snapshot={snapshot} />}
      <ZonePicker now={snapshot.now} />
      <SkewNotice />
      {phase ? <Notice tone="warning">{t(`ny.${phase}`)}</Notice> : null}
      {rule !== 'off' ? (
        <Notice tone={rule === 'ok' ? 'success' : 'warning'}>{t(`rule_${rule}`)}</Notice>
      ) : null}
    </div>
  );
}
