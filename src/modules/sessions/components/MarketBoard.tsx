import { useState } from 'react';
import { Link, useLocation } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useSiteSettings } from '@/core/site/settings';
import { useFocus } from '@/shared/market/focus';
import { FocusChip } from '@/shared/market/FocusChip';
import { cx } from '@/shared/ui';
import { useNews } from '../data/news.store';
import { dayRange } from '../logic/news';
import type { EconEvent } from '../logic/news';
import { duration } from '../logic/time';
import { useSnapshot } from '../logic/useSnapshot';
import { MarketClosed } from './MarketClosed';
import { NewsChip, NewsDetails } from './NewsDetails';
import { Timeline } from './Timeline';
import { useDesigns } from './designs';
import styles from './news.module.css';

/**
 * "Market now" on the home pages: what is trading, the important releases and, for members, today's timeline.
 * Visitors get the shorter form, and only while the admins show it.
 */
export default function MarketBoard() {
  const { t } = useTranslation('sessions');
  const member = useLocation().pathname.startsWith('/app');
  const { config } = useSiteSettings();
  const { snapshot, settings } = useSnapshot();
  const { events } = useNews();
  const { timeline } = useDesigns();
  const focus = useFocus();
  const [chosen, setChosen] = useState<EconEvent | null>(null);
  if (!member && !config.boards.market) return null;

  const { tz } = settings;
  const end = dayRange(snapshot.now, tz, 1)[1];
  const important = events
    .filter((e) => e.importance >= 2 && e.kind !== 'holiday' && e.at >= snapshot.now - 3_600_000 && e.at < end)
    .slice(0, member ? 5 : 3);
  const open = snapshot.sessions.filter((s) => s.open);

  return (
    <section className={styles.board} aria-labelledby="market-board-title">
      <header className={styles.boardHead}>
        <h2 id="market-board-title">{t('board.title')}</h2>
        <FocusChip />
      </header>
      <MarketClosed snapshot={snapshot} tz={tz} />
      <ul className={styles.markets}>
        {focus !== 'forex' ? (
          <li className={styles.marketOpen}>
            <strong>{t('board.crypto')}</strong>
            <span>24/7</span>
          </li>
        ) : null}
        {focus !== 'crypto'
          ? open.map((s) => (
              <li key={s.id} className={styles.marketOpen}>
                <strong>{t(`names.${s.id}`)}</strong>
                <span>
                  {t('closesIn')} <bdi dir="ltr">{duration(s.msLeft)}</bdi>
                </span>
              </li>
            ))
          : null}
        {focus !== 'crypto' && !open.length && !snapshot.marketClosed && snapshot.next ? (
          <li>
            <strong>{t(`names.${snapshot.next.id}`)}</strong>
            <span>
              {t('opensIn')} <bdi dir="ltr">{duration(snapshot.next.msLeft)}</bdi>
            </span>
          </li>
        ) : null}
      </ul>
      {important.length ? (
        <>
          <h3>{t('board.news')}</h3>
          <ul className={styles.boardNews}>
            {important.map((e) => (
              <li key={e.id}>
                <NewsChip event={e} now={snapshot.now} tz={tz} onOpen={setChosen} />
              </li>
            ))}
          </ul>
        </>
      ) : null}
      {member ? (
        <>
          {focus !== 'crypto' ? (
            <details className={cx(styles.boardTimeline)}>
              <summary>{t('tabTimeline')}</summary>
              <Timeline snapshot={snapshot} tz={tz} design={timeline} />
            </details>
          ) : null}
          <Link className={styles.more} to="/app/sessions">
            {t('board.more')}
          </Link>
        </>
      ) : null}
      <NewsDetails event={chosen} now={snapshot.now} tz={tz} onClose={() => setChosen(null)} />
    </section>
  );
}
