import { useEffect } from 'react';
import { useSession } from '@/core/session/store';
import { refreshAlerts, refreshAlertsIfStale } from '../alerts.store';

/** Keeps the alerts fresh while a signed-in person has the page open: at start, every 60 s while visible, and when the tab comes back. */
export function useAlertsPolling(): void {
  const session = useSession();
  const userId = session.status === 'authenticated' ? session.user.id : null;
  useEffect(() => {
    if (!userId) return;
    void refreshAlerts();
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') void refreshAlerts();
    }, 60_000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') void refreshAlertsIfStale();
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onVisible);
    };
  }, [userId]);
}
