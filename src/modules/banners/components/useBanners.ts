import { useEffect, useState } from 'react';
import { reportError } from '@/core/errors/report';
import { useSession } from '@/core/session/store';
import { autoRefresh } from '@/shared/time/autoRefresh';
import { listBanners } from '../data/banners.repository';
import type { Banner } from '../data/banners.repository';

// The last answer per person, so returning to a page shows the banners at once while they are read again.
const cache = new Map<string, Banner[]>();

export function useBanners() {
  const session = useSession();
  const key = session.status === 'authenticated' ? session.user.id : 'guest';
  const [state, setState] = useState<{
    key: string;
    phase: 'loading' | 'failed' | 'ready';
    banners: Banner[];
  }>(() => ({ key, phase: cache.has(key) ? 'ready' : 'loading', banners: cache.get(key) ?? [] }));
  const [attempt, setAttempt] = useState(0);
  useEffect(() => autoRefresh(() => setAttempt((n) => n + 1), 60_000), []);
  useEffect(() => {
    if (session.status === 'loading') return;
    let current = true;
    listBanners()
      .then((banners) => {
        cache.set(key, banners);
        if (current) setState({ key, phase: 'ready', banners });
      })
      .catch((error) => {
        reportError(error, { moduleId: 'banners', code: 'BANNERS_LIST_FAILED' });
        if (current) setState({ key, phase: 'failed', banners: cache.get(key) ?? [] });
      });
    return () => {
      current = false;
    };
  }, [key, session.status, attempt]);
  const fresh = state.key === key ? state : { key, phase: 'loading' as const, banners: cache.get(key) ?? [] };
  return { ...fresh, signedIn: key !== 'guest', reload: () => setAttempt((n) => n + 1) };
}

export const forgetBanners = (): void => cache.clear();
