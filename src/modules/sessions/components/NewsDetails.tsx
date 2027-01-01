import { useTranslation } from 'react-i18next';
import { Button, ButtonLink, Dialog, cx } from '@/shared/ui';
import { dayRange, formatValue, kindOf, phaseOf, surpriseOf, toIcs, usualEffect } from '../logic/news';
import type { EconEvent } from '../logic/news';
import { getSnapshot } from '../logic/sessions';
import { saveSettings, useSettings } from '../logic/settings';
import { clockLabel, duration } from '../logic/time';
import styles from './news.module.css';

export function Importance({ level }: { level: number }) {
  const { t } = useTranslation('sessions');
  return (
    <span
      className={cx(styles.importance, styles[`level${level}`])}
      role="img"
      aria-label={t(`news.level.${level}`)}
    >
      {[1, 2, 3].map((i) => (
        <i key={i} className={i <= level ? styles.on : undefined} />
      ))}
    </span>
  );
}

/** The small box under the clock naming the release that is about to happen or has just been published. */
export function NewsChip({
  event,
  now,
  tz,
  onOpen,
  brief = false,
}: {
  event: EconEvent;
  now: number;
  tz: string;
  onOpen: (event: EconEvent) => void;
  /** Visitors: the published figure stays behind the account. */
  brief?: boolean;
}) {
  const { t } = useTranslation('sessions');
  return (
    <button
      type="button"
      className={cx(styles.chip, styles[`level${event.importance}`])}
      onClick={() => onOpen(event)}
    >
      <Importance level={event.importance} />
      <bdi dir="ltr" className={styles.chipName}>
        {event.currency} · {event.name}
      </bdi>
      <span className={styles.chipWhen}>
        {event.actual !== null && !brief ? (
          <>
            {t('news.actual')}: <bdi dir="ltr">{formatValue(event, event.actual)}</bdi>
          </>
        ) : event.at > now ? (
          <bdi dir="ltr">{duration(event.at - now)}</bdi>
        ) : (
          <bdi dir="ltr">{clockLabel(event.at, tz)}</bdi>
        )}
      </span>
    </button>
  );
}

function download(event: EconEvent) {
  const url = URL.createObjectURL(new Blob([toIcs([event])], { type: 'text/calendar' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `${event.currency}-event.ics`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** What a visitor sees: what the release is, in a few lines, and the way to the rest. */
function Brief({ event, now, tz }: { event: EconEvent; now: number; tz: string }) {
  const { t } = useTranslation('sessions');
  const { key } = kindOf(event);
  return (
    <div className={styles.details}>
      <p className={styles.meta}>
        <Importance level={event.importance} />
        <span>{t(`news.level.${event.importance}`)}</span>
        {event.exactTime ? <bdi dir="ltr">{clockLabel(event.at, tz)}</bdi> : null}
      </p>
      {phaseOf(event, now) === 'upcoming' && event.exactTime ? (
        <p className={styles.countdown}>
          {t('news.in')} <bdi dir="ltr">{duration(event.at - now)}</bdi>
        </p>
      ) : null}
      <p className={styles.clamp}>{t(`news.kb.${key}.what`)}</p>
      <div className={styles.gate}>
        <p>{t('news.guest.text')}</p>
        <div className={styles.actions}>
          <ButtonLink to="/auth/register" variant="brand">
            {t('news.guest.register')}
          </ButtonLink>
          <ButtonLink to="/auth/login" variant="secondary">
            {t('news.guest.login')}
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}

function Body({ event, now, tz }: { event: EconEvent; now: number; tz: string }) {
  const { t, i18n } = useTranslation('sessions');
  const { watched } = useSettings();
  const lang = i18n.language === 'en' ? 'en' : 'fa';
  const { key } = kindOf(event);
  const surprise = surpriseOf(event);
  const phase = phaseOf(event, now);
  const note = lang === 'en' ? event.noteEn : event.noteFa;
  const open = getSnapshot(event.at, tz).active;
  const when = new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : 'fa-IR-u-ca-gregory-nu-latn', {
    timeZone: tz,
    weekday: 'long',
    day: 'numeric',
    month: 'short',
  }).format(event.at);
  const effect = (direction: 'above' | 'below') => {
    const result = usualEffect(event, direction);
    if (!result) return null;
    return (
      <p className={styles.assets}>
        <b>{t('news.usually')}</b>
        <span>
          {event.currency} {t(`news.dir.${result.currency}`)}
        </span>
        {result.assets.map((a) => (
          <span key={a.symbol}>
            {t(`news.asset.${a.symbol}`)} {t(`news.dir.${a.dir}`)}
          </span>
        ))}
      </p>
    );
  };
  const watching = watched.includes(event.id);

  return (
    <div className={styles.details}>
      <p className={styles.meta}>
        <Importance level={event.importance} />
        <span>{t(`news.level.${event.importance}`)}</span>
        <span>
          {when}، <bdi dir="ltr">{event.exactTime ? clockLabel(event.at, tz) : '—'}</bdi>
        </span>
      </p>
      {phase === 'upcoming' && event.exactTime ? (
        <p className={styles.countdown}>
          {t('news.in')} <bdi dir="ltr">{duration(event.at - now)}</bdi>
        </p>
      ) : null}
      {event.kind === 'indicator' ? (
        <dl className={styles.figures}>
          {(['actual', 'forecast', 'previous'] as const).map((field) => (
            <div key={field}>
              <dt>{t(`news.${field}`)}</dt>
              <dd dir="ltr">{formatValue(event, event[field])}</dd>
            </div>
          ))}
        </dl>
      ) : null}
      {surprise ? (
        <p className={cx(styles.surprise, styles[surprise])}>{t(`news.surprise.${surprise}`)}</p>
      ) : null}
      <h3>{t('news.whatIs')}</h3>
      <p>{t(`news.kb.${key}.what`)}</p>
      {key === 'holiday' || key === 'speech' ? (
        <p>{t(`news.kb.${key}.higher`)}</p>
      ) : (
        <>
          <h3>{t('news.ifHigher')}</h3>
          <p>{t(`news.kb.${key}.higher`)}</p>
          {effect('above')}
          <h3>{t('news.ifLower')}</h3>
          <p>{t(`news.kb.${key}.lower`)}</p>
          {effect('below')}
        </>
      )}
      {note ? (
        <>
          <h3>{t('news.editorNote')}</h3>
          <p>{note}</p>
        </>
      ) : null}
      <p className={styles.muted}>
        {t('news.openThen')}: {open.length ? open.map((id) => t(`names.${id}`)).join('، ') : t('none')}
      </p>
      <p className={styles.muted}>{t('news.disclaimer')}</p>
      <div className={styles.actions}>
        <Button
          variant={watching ? 'secondary' : 'primary'}
          aria-pressed={watching}
          onClick={() =>
            saveSettings({
              watched: watching ? watched.filter((id) => id !== event.id) : [...watched, event.id].slice(-50),
            })
          }
        >
          {t(watching ? 'news.unwatch' : 'news.watch')}
        </Button>
        {event.at >= dayRange(now, tz)[0] ? (
          <Button variant="ghost" onClick={() => download(event)}>
            {t('news.addToCalendar')}
          </Button>
        ) : null}
      </div>
    </div>
  );
}

/** Everything about one release: what it is, the figures and what a surprise usually means. */
export function NewsDetails({
  event,
  now,
  tz,
  onClose,
  brief = false,
}: {
  event: EconEvent | null;
  now: number;
  tz: string;
  onClose: () => void;
  brief?: boolean;
}) {
  const common = useTranslation('common').t;
  return (
    <Dialog
      open={event !== null}
      onClose={onClose}
      title={event ? `${event.currency} · ${event.name}` : ''}
      closeLabel={common('actions.close')}
    >
      {!event ? null : brief ? (
        <Brief event={event} now={now} tz={tz} />
      ) : (
        <Body event={event} now={now} tz={tz} />
      )}
    </Dialog>
  );
}
