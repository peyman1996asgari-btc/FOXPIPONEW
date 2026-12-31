import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { IconButton, cx } from '@/shared/ui';
import { useNews } from '../data/news.store';
import { spotlight } from '../logic/news';
import type { EconEvent } from '../logic/news';
import { useSettings } from '../logic/settings';
import { useSnapshot } from '../logic/useSnapshot';
import { NewsDetails } from './NewsDetails';
import styles from './news.module.css';

/** An icon in the top bar only while there is a release the person wants to hear about: before it and for a while after. */
export default function TopbarNews() {
  const { t } = useTranslation('sessions');
  const { events, windows } = useNews();
  const { news: levels, tz } = useSettings();
  const { snapshot } = useSnapshot();
  const [chosen, setChosen] = useState<EconEvent | null>(null);
  const event = spotlight(events, snapshot.now, windows, levels);
  if (!event && !chosen) return null;
  return (
    <>
      {event ? (
        <IconButton
          icon="megaphone"
          className={cx(styles.topbar, event.importance === 3 ? styles.topbarHigh : undefined)}
          label={`${t(event.actual !== null ? 'news.resultOut' : 'news.soon')}: ${event.currency} ${event.name}`}
          onClick={() => setChosen(event)}
        />
      ) : null}
      <NewsDetails event={chosen} now={snapshot.now} tz={tz} onClose={() => setChosen(null)} />
    </>
  );
}
