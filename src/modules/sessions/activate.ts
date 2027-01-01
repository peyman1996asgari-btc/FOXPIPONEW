import { nowMs } from '@/shared/time/clock';
import { bus } from '@/core/events/bus';
import { getNews, resetNews, subscribeNews } from './data/news.store';
import { dueNewsAlerts, formatValue } from './logic/news';
import { dueAlerts, getSnapshot } from './logic/sessions';
import { readSettings } from './logic/settings';

/** While the module is open: asks for a notice before a session opens or closes, and around economic releases. */
export function startSessionAlerts(): () => void {
  const fired = new Set<string>();
  const check = () => {
    const settings = readSettings();
    const now = nowMs();
    if (settings.alerts)
      for (const a of dueAlerts(getSnapshot(now, settings.tz), fired)) {
        bus.emit('alert.requested', {
          messageKey: `sessions:notify.${a.id}.soon_${a.type}`,
          params: { minutes: a.minutes },
          severity: 'info',
          sourceModule: 'sessions',
          dedupeKey: a.key,
        });
      }
    const { events, windows } = getNews();
    const choice = { levels: settings.news, watched: settings.watched };
    for (const n of dueNewsAlerts(events, now, windows, choice, fired)) {
      const { event, type } = n;
      bus.emit('alert.requested', {
        messageKey: `sessions:news.notify.${type}`,
        params: {
          currency: event.currency,
          title: event.name.slice(0, 100),
          minutes: n.minutes,
          actual: formatValue(event, event.actual),
          forecast: formatValue(event, event.forecast),
        },
        severity:
          type === 'result' && event.importance === 3
            ? 'critical'
            : event.importance > 1
              ? 'warning'
              : 'info',
        sourceModule: 'sessions',
        dedupeKey: n.key,
      });
    }
  };
  const stopNews = subscribeNews(check);
  const timer = setInterval(check, 30_000);
  return () => {
    clearInterval(timer);
    stopNews();
    resetNews();
  };
}
