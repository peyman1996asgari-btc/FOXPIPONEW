import { bus } from '@/core/events/bus';
import { reportError } from '@/core/errors/report';
import { unsubscribeDevice } from '@/shared/pwa/push';
import { getSession } from '@/core/session/store';
import { refreshAlerts, resetAlerts } from './alerts.store';
import { insertAlert } from './data/alerts.repository';
import { alertRequestSchema } from './data/alerts.schemas';
import { armSound } from './lib/sound';

/** Registers the module's Event Bus listeners (architecture: alerts listens to alert.requested and writes system_alerts). */
export function startAlerts(): () => void {
  if (typeof window !== 'undefined') armSound();
  const stopRequests = bus.on('alert.requested', (payload) => {
    const parsed = alertRequestSchema.safeParse(payload);
    if (!parsed.success) {
      reportError(new Error('Invalid alert request'), { moduleId: 'alerts', code: 'ALERT_REQUEST_INVALID' });
      return;
    }
    // Alerts exist only for a signed-in person; without a session the request is dropped, not queued.
    if (getSession().status !== 'authenticated') return;
    const v = parsed.data;
    void insertAlert({
      moduleId: v.sourceModule,
      severity: v.severity,
      messageKey: v.messageKey,
      params: v.params ?? {},
      dedupeKey: v.dedupeKey,
    })
      .then(() => refreshAlerts())
      .catch((error) => reportError(error, { moduleId: 'alerts', code: 'ALERT_WRITE_FAILED' }));
  });
  let signedIn = false;
  const stopSession = bus.on('session.changed', ({ userId }) => {
    // Signing out ends this device's notifications: a shared phone must not keep receiving them.
    if (userId === null && signedIn) void unsubscribeDevice().catch(() => undefined);
    signedIn = userId !== null;
    if (userId === null) resetAlerts();
  });
  return () => {
    stopRequests();
    stopSession();
  };
}
