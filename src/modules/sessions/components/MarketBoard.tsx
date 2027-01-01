import { useState } from 'react';
import { Link, useLocation } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useSiteSettings } from '@/core/site/settings';
import { cx } from '@/shared/ui';
import { useNews } from '../data/news.store';
import { dayRange } from '../logic/news';
import type { EconEvent } from '../logic/news';
import type { SessionState } from '../logic/sessions';
import { clockLabel, duration } from '../logic/time';
import { useSnapshot } from '../logic/useSnapshot';
import { MarketClosed } from './MarketClosed';
import { NewsChip, NewsDetails } from './NewsDetails';
import { Timeline } from './Timeline';
import { useDesigns } from './designs';
import { MARKS } from './marks';
import styles from './news.module.css';

/** How far an open session has run, percent. */
const progress = (s: SessionState, now: number) =>
  Math.min(100, Math.max(0, ((now - s.start) / (s.end - s.start)) * 100));

/**
 * "Market now" on the home pages: the forex sessions, the important releases and, for members, today's timeline.
 * Visitors get the shorter form, and only while the admins show it.
 */
export default function MarketBoard() {
  const { t } = useTranslation('sessions');
  const member = useLocation().pathname.startsWith('/app');
  const { config } = useSiteSettings();
  const { snapshot, settings } = useSnapshot();
  const { events } = useNews();
  const { timeline } = useDesigns();
  const [chosen, setChosen] = useState<EconEvent | null>(null);
  if (!member && !config.boards.market) return null;

  const { tz } = settings;
  const end = dayRange(snapshot.now, tz, 1)[1];
  const important = events
    .filter(
      (e) => e.importance >= 2 && e.kind !== 'holiday' && e.at >= snapshot.now - 3_600_000 && e.at < end,
    )
    .slice(0, member ? 5 : 3);
  // Open markets first, then the ones that open soonest.
  const sessions = [...snapshot.sessions].sort(
    (a, b) => Number(b.open) - Number(a.open) || a.msLeft - b.msLeft,
  );

  return (
    <section className={styles.board} aria-labelledby="market-board-title">
      <header className={styles.boardHead}>
        <h2 id="market-board-title">{t('board.title')}</h2>
        <span className={cx(styles.status, snapshot.active.length > 0 && styles.statusOn)}>
          {t(snapshot.active.length ? 'board.openCount' : 'board.noneOpen', {
            count: snapshot.active.length,
          })}
        </span>
      </header>
      <MarketClosed snapshot={snapshot} tz={tz} />
      <ul className={styles.markets}>
        {sessions.map((s) => (
          <li key={s.id} className={cx(styles.market, s.open && styles.marketOpen)} data-session={s.id}>
            <span className={styles.mark} aria-hidden="true">
              {MARKS[s.id]}
            </span>
            <strong>{t(`names.${s.id}`)}</strong>
            <span className={styles.pill}>{t(s.open ? 'open' : 'closed')}</span>
            <span className={styles.when}>
              {t(s.open ? 'closesIn' : 'opensIn')} <bdi dir="ltr">{duration(s.msLeft)}</bdi>
            </span>
            <bdi dir="ltr" className={styles.hours}>
              {clockLabel(s.start, tz)} – {clockLabel(s.end, tz)}
            </bdi>
            <span className={styles.progress} aria-hidden="true">
              <span style={{ inlineSize: `${s.open ? progress(s, snapshot.now) : 0}%` }} />
            </span>
          </li>
        ))}
      </ul>
      {important.length ? (
        <>
          <h3>{t('board.news')}</h3>
          <ul className={styles.boardNews}>
            {important.map((e) => (
              <li key={e.id}>
                <NewsChip event={e} now={snapshot.now} tz={tz} onOpen={setChosen} brief={!member} />
              </li>
            ))}
          </ul>
        </>
      ) : null}
      {member ? (
        <>
          <details className={styles.boardTimeline}>
            <summary>{t('tabTimeline')}</summary>
            <Timeline snapshot={snapshot} tz={tz} design={timeline} />
          </details>
          <Link className={styles.more} to="/app/sessions">
            {t('board.more')}
          </Link>
        </>
      ) : null}
      <NewsDetails
        event={chosen}
        now={snapshot.now}
        tz={tz}
        onClose={() => setChosen(null)}
        brief={!member}
      />
    </section>
  );
}
