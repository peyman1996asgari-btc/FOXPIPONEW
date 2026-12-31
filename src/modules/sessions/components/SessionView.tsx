import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useFocus } from '@/shared/market/focus';
import { FocusChip } from '@/shared/market/FocusChip';
import { useDeviceSkew } from '@/shared/time/clock';
import { Dialog, IconButton, Notice, Segmented, Select } from '@/shared/ui';
import { useNews } from '../data/news.store';
import { dayRange, nearBigNews, spotlight } from '../logic/news';
import type { EconEvent } from '../logic/news';
import { newYorkPhase } from '../logic/sessions';
import { TIMEZONES, saveSettings, useSettings } from '../logic/settings';
import type { SessionSettings } from '../logic/settings';
import type { Snapshot } from '../logic/sessions';
import { clockLabel, gmtLabel } from '../logic/time';
import { Clock } from './Clock';
import { DialStage } from './DialStage';
import { MarketClosed } from './MarketClosed';
import { NewsChip, NewsDetails } from './NewsDetails';
import { SessionPreferences } from './SessionPreferences';
import { Timeline } from './Timeline';
import { useDesigns } from './designs';
import styles from './classic.module.css';

export const zoneName = (tz: string): string => (tz.split('/').pop() ?? tz).replace('_', ' ');

/** The time zone of the clock, right under it. */
export function ZonePicker({ now, showTime = true }: { now: number; showTime?: boolean }) {
  const { t } = useTranslation('sessions');
  const { tz } = useSettings();
  return (
    <div className={styles.zone}>
      {showTime ? (
        <p>
          <bdi dir="ltr">{clockLabel(now, tz, true)}</bdi>
          <small dir="ltr">{gmtLabel(tz, now)}</small>
        </p>
      ) : null}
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

/** The clock and the timeline in the chosen designs, with the module's own settings behind the gear. */
export function SessionView({ snapshot, tz }: { snapshot: Snapshot; tz: string }) {
  const { t } = useTranslation('sessions');
  const common = useTranslation('common').t;
  const focus = useFocus();
  const { rules } = useSettings();
  const { clock, timeline } = useDesigns();
  const news = useNews();
  const [tab, setTab] = useState<'clock' | 'timeline'>('clock');
  const [gear, setGear] = useState(false);
  const [chosen, setChosen] = useState<EconEvent | null>(null);
  const phase = newYorkPhase(snapshot);
  const { rule, active } = snapshot;

  const [from, to] = dayRange(snapshot.now, tz);
  const today = news.events.filter((e) => e.importance >= 2 && e.kind !== 'holiday' && e.at >= from && e.at < to);
  const next = spotlight(news.events, snapshot.now, news.windows);
  const quiet = rules.enabled ? nearBigNews(news.events, snapshot.now, rules.newsMinutes) : null;

  return (
    <div className={styles.view}>
      <div className={styles.topRow}>
        <FocusChip />
        <IconButton icon="settings" label={t('quickSettings')} onClick={() => setGear(true)} />
      </div>
      <MarketClosed snapshot={snapshot} tz={tz} />
      {snapshot.marketClosed && focus !== 'crypto' ? null : (
        <p className={styles.headline}>
          {active.length
            ? active.map((id) => t(`names.${id}`)).join('، ')
            : t(focus === 'crypto' ? 'cryptoAlways' : 'noSession')}
        </p>
      )}
      <Segmented
        label={t('viewAs')}
        value={tab}
        options={[
          { value: 'clock', label: t('tabClock') },
          { value: 'timeline', label: t('tabTimeline') },
        ]}
        onChange={setTab}
      />
      {tab === 'timeline' ? (
        <Timeline snapshot={snapshot} tz={tz} design={timeline} />
      ) : clock === 'digital' ? (
        <Clock snapshot={snapshot} tz={tz} />
      ) : (
        <DialStage design={clock} snapshot={snapshot} tz={tz} news={today} onNews={setChosen} />
      )}
      {next ? <NewsChip event={next} now={snapshot.now} tz={tz} onOpen={setChosen} /> : null}
      {/* The digital clock already shows the time itself. */}
      <ZonePicker now={snapshot.now} showTime={!(tab === 'clock' && clock === 'digital')} />
      <SkewNotice />
      {phase ? <Notice tone="warning">{t(`ny.${phase}`)}</Notice> : null}
      {quiet ? <Notice tone="warning">{t('rule_news', { name: `${quiet.currency} ${quiet.name}` })}</Notice> : null}
      {rule !== 'off' ? (
        <Notice tone={rule === 'ok' && !quiet ? 'success' : 'warning'}>{t(`rule_${rule}`)}</Notice>
      ) : null}
      <NewsDetails event={chosen} now={snapshot.now} tz={tz} onClose={() => setChosen(null)} />
      <Dialog open={gear} onClose={() => setGear(false)} title={t('quickSettings')} closeLabel={common('actions.close')}>
        {gear ? <SessionPreferences /> : null}
      </Dialog>
    </div>
  );
}
