import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, EmptyState, ErrorState, Panel, Segmented, Skeleton, cx } from '@/shared/ui';
import { loadNews, useNews } from '../data/news.store';
import { dayRange, formatValue, surpriseOf, toIcs } from '../logic/news';
import type { EconEvent } from '../logic/news';
import { clockLabel, duration } from '../logic/time';
import { Importance, NewsDetails } from './NewsDetails';
import styles from './news.module.css';

type Day = '-1' | '0' | '1' | 'week';

function exportAll(events: EconEvent[]) {
  const url = URL.createObjectURL(new Blob([toIcs(events)], { type: 'text/calendar' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = 'economic-calendar.ics';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** The economic calendar at the end of the sessions page. */
export function EconomicCalendar({ now, tz }: { now: number; tz: string }) {
  const { t, i18n } = useTranslation('sessions');
  const common = useTranslation('common').t;
  const { phase, events } = useNews();
  const [day, setDay] = useState<Day>('0');
  const [levels, setLevels] = useState<number[]>([1, 2, 3]);
  const [currency, setCurrency] = useState('');
  const [chosen, setChosen] = useState<EconEvent | null>(null);

  if (phase === 'off') return null;

  const range: [number, number] =
    day === 'week' ? [dayRange(now, tz)[0], dayRange(now, tz, 6)[1]] : dayRange(now, tz, Number(day));
  const inRange = events.filter((e) => e.at >= range[0] && e.at < range[1]);
  const currencies = [...new Set(events.map((e) => e.currency))].sort();
  const shown = inRange.filter(
    (e) => levels.includes(e.importance) && (!currency || e.currency === currency),
  );
  const nextUp = events.find((e) => e.at > now && e.importance === 3);
  const dayName = new Intl.DateTimeFormat(i18n.language === 'en' ? 'en-GB' : 'fa-IR-u-ca-gregory-nu-latn', {
    timeZone: tz,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  return (
    <Panel tone="sessions" title={t('news.title')}>
      <div className={styles.calendar}>
        {nextUp ? (
          <button type="button" className={cx(styles.chip, styles.level3)} onClick={() => setChosen(nextUp)}>
            <span>{t('news.nextBig')}</span>
            <bdi dir="ltr" className={styles.chipName}>
              {nextUp.currency} · {nextUp.name}
            </bdi>
            <bdi dir="ltr" className={styles.chipWhen}>
              {nextUp.at - now < 86_400_000
                ? duration(nextUp.at - now)
                : `${Math.round((nextUp.at - now) / 86_400_000)}d`}
            </bdi>
          </button>
        ) : null}
        <Segmented
          label={t('news.day')}
          value={day}
          options={(['-1', '0', '1', 'week'] as const).map((d) => ({ value: d, label: t(`news.days.${d}`) }))}
          onChange={setDay}
        />
        <div className={styles.filters}>
          <div className={styles.levels} role="group" aria-label={t('news.importance')}>
            {[3, 2, 1].map((level) => (
              <button
                key={level}
                type="button"
                className={styles.filter}
                aria-pressed={levels.includes(level)}
                onClick={() =>
                  setLevels((old) => (old.includes(level) ? old.filter((l) => l !== level) : [...old, level]))
                }
              >
                <Importance level={level} />
                {t(`news.level.${level}`)}
              </button>
            ))}
          </div>
          <label className={styles.currency}>
            <span>{t('news.currency')}</span>
            <select value={currency} onChange={(e) => setCurrency(e.target.value)}>
              <option value="">{t('news.allCurrencies')}</option>
              {currencies.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
        </div>

        {phase === 'loading' ? (
          <Skeleton height="160px" />
        ) : phase === 'failed' ? (
          <ErrorState
            title={t('news.failed')}
            retryLabel={common('actions.retry')}
            onRetry={() => void loadNews(true)}
          />
        ) : shown.length === 0 ? (
          <EmptyState title={t('news.empty')} />
        ) : (
          <ul className={styles.events}>
            {shown.map((e, i) => {
              const heading = dayName.format(e.at);
              const surprise = surpriseOf(e);
              return (
                <li key={e.id}>
                  {day === 'week' && (i === 0 || dayName.format(shown[i - 1]!.at) !== heading) ? (
                    <h3 className={styles.dayHeading}>{heading}</h3>
                  ) : null}
                  <button
                    type="button"
                    className={cx(styles.event, styles[`level${e.importance}`], e.at < now && styles.past)}
                    onClick={() => setChosen(e)}
                  >
                    <bdi dir="ltr" className={styles.time}>
                      {e.exactTime ? clockLabel(e.at, tz) : '—'}
                    </bdi>
                    <span className={styles.ccy}>{e.currency}</span>
                    <Importance level={e.importance} />
                    <bdi dir="ltr" className={styles.name}>
                      {e.name}
                    </bdi>
                    <span className={styles.values}>
                      <span>
                        {t('news.actual')}{' '}
                        <bdi dir="ltr" className={surprise ? styles[surprise] : undefined}>
                          {formatValue(e, e.actual)}
                        </bdi>
                      </span>
                      <span>
                        {t('news.forecast')} <bdi dir="ltr">{formatValue(e, e.forecast)}</bdi>
                      </span>
                      <span>
                        {t('news.previous')} <bdi dir="ltr">{formatValue(e, e.previous)}</bdi>
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        <div className={styles.footer}>
          {shown.length ? (
            <Button variant="ghost" onClick={() => exportAll(shown)}>
              {t('news.exportList')}
            </Button>
          ) : null}
          <p className={styles.muted}>
            {t('news.source')}{' '}
            <a href="https://biquote.io" target="_blank" rel="noopener noreferrer">
              biquote
            </a>
          </p>
        </div>
      </div>
      <NewsDetails event={chosen} now={now} tz={tz} onClose={() => setChosen(null)} />
    </Panel>
  );
}
