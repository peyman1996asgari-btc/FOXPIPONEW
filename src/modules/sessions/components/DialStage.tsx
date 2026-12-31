import { useTranslation } from 'react-i18next';
import type { ClockDesign } from '@/core/site/config';
import { cx } from '@/shared/ui';
import type { EconEvent } from '../logic/news';
import type { SessionId, Snapshot } from '../logic/sessions';
import { clockLabel } from '../logic/time';
import { ClassicDial } from './ClassicDial';
import { OrbitDial, RadarDial, WatchDial } from './Dials';
import classic from './classic.module.css';

const CITY_ZONES: Record<SessionId, string> = {
  sydney: 'Australia/Sydney',
  tokyo: 'Asia/Tokyo',
  frankfurt: 'Europe/Berlin',
  london: 'Europe/London',
  newyork: 'America/New_York',
};

const DIALS = { classic: ClassicDial, orbit: OrbitDial, watch: WatchDial, radar: RadarDial } as const;

/** The chosen analog design with depth around it, and the local time of every market city underneath. */
export function DialStage({
  design,
  snapshot,
  tz,
  news,
  onNews,
}: {
  design: Exclude<ClockDesign, 'digital'>;
  snapshot: Snapshot;
  tz: string;
  news: EconEvent[];
  onNews: (event: EconEvent) => void;
}) {
  const { t } = useTranslation('sessions');
  const Dial = DIALS[design];
  return (
    <div className={classic.stage} data-design={design}>
      <Dial snapshot={snapshot} tz={tz} news={news} onNews={onNews} />
      <ul className={classic.cities}>
        {snapshot.sessions.map((s) => (
          <li key={s.id} className={cx(classic[s.id], s.open && classic.cityOpen)}>
            <span>{t(`names.${s.id}`)}</span>
            <bdi dir="ltr">{clockLabel(snapshot.now, CITY_ZONES[s.id])}</bdi>
            <span className={classic.cityState}>{t(s.open ? 'open' : 'closed')}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
