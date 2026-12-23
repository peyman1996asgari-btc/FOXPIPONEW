import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router';
import { useSession } from '@/core/session/store';
import { noteSession, trackView } from '../data/analytics.repository';
import { normalizePath } from '../lib/path';
import { trackingAllowed, visitorId } from '../lib/visitor';

const NOTED_KEY = 'session-noted.foxpipo';

/** Counts page views (path only) and, once a day per signed-in person, the active day and sign-in. Mounted once through the app.root slot. Renders nothing. */
export default function PageViewTracker() {
  const { pathname } = useLocation();
  const session = useSession();
  const last = useRef<{ path: string; at: number } | null>(null);
  const userId = session.status === 'authenticated' ? session.user.id : null;

  useEffect(() => {
    if (!trackingAllowed()) return;
    const path = normalizePath(pathname, import.meta.env.BASE_URL);
    if (!path) return;
    const now = Date.now();
    if (last.current && last.current.path === path && now - last.current.at < 30_000) return;
    last.current = { path, at: now };
    void trackView(path, visitorId());
  }, [pathname]);

  useEffect(() => {
    if (!userId || !trackingAllowed()) return;
    const stamp = `${userId}:${new Date().toISOString().slice(0, 10)}`;
    try {
      if (window.localStorage.getItem(NOTED_KEY) === stamp) return;
    } catch {
      // no storage: it is noted once per page load
    }
    void noteSession().then((ok) => {
      if (!ok) return;
      try {
        window.localStorage.setItem(NOTED_KEY, stamp);
      } catch {
        // ignore
      }
    });
  }, [userId]);

  return null;
}
