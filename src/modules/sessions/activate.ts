import { nowMs } from '@/shared/time/clock';
import { bus } from '@/core/events/bus';
import { dueAlerts, getSnapshot } from './logic/sessions';
import { readSettings } from './logic/settings';

/** While the module is open: asks for a notice shortly before a session opens or closes. */
export function startSessionAlerts(): () => void {
  const fired = new Set<string>();
  const check = () => {
    const settings = readSettings();
    if (!settings.alerts) return;
    for (const a of dueAlerts(getSnapshot(nowMs(), settings.tz), fired)) {
      bus.emit('alert.requested', {
        messageKey: `sessions:notify.${a.id}.soon_${a.type}`,
        params: { minutes: a.minutes },
        severity: 'info',
        sourceModule: 'sessions',
        dedupeKey: a.key,
      });
    }
  };
  const timer = setInterval(check, 30_000);
  return () => clearInterval(timer);
}
