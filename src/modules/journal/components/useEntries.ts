import { useCallback, useEffect, useState } from 'react';
import { reportError } from '@/core/errors/report';
import { useSession } from '@/core/session/store';
import { listEntries } from '../data/journal.repository';
import type { EntrySummary } from '../data/journal.schemas';

interface State {
  phase: 'loading' | 'failed' | 'ready';
  entries: EntrySummary[];
  hasMore: boolean;
}

const LOADING: State = { phase: 'loading', entries: [], hasMore: false };

/** The newest entries of the signed-in person. State is local, so nothing survives a sign-out. */
export function useEntries(pageSize: number) {
  const session = useSession();
  const userId = session.status === 'authenticated' ? session.user.id : null;
  const [state, setState] = useState<State>(LOADING);
  const [moreBusy, setMoreBusy] = useState(false);
  const [moreFailed, setMoreFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    setState(LOADING);
    listEntries(0, pageSize)
      .then((entries) => {
        if (current) setState({ phase: 'ready', entries, hasMore: entries.length === pageSize });
      })
      .catch((error) => {
        reportError(error, { moduleId: 'journal', code: 'JOURNAL_LIST_FAILED' });
        if (current) setState({ ...LOADING, phase: 'failed' });
      });
    return () => {
      current = false;
    };
  }, [userId, pageSize, attempt]);

  const loadMore = useCallback(async () => {
    setMoreBusy(true);
    setMoreFailed(false);
    try {
      const next = await listEntries(state.entries.length, pageSize);
      setState((prev) => {
        const known = new Set(prev.entries.map((e) => e.id));
        return {
          phase: 'ready',
          entries: [...prev.entries, ...next.filter((e) => !known.has(e.id))],
          hasMore: next.length === pageSize,
        };
      });
    } catch (error) {
      reportError(error, { moduleId: 'journal', code: 'JOURNAL_LIST_FAILED' });
      setMoreFailed(true);
    } finally {
      setMoreBusy(false);
    }
  }, [state.entries.length, pageSize]);

  return { ...state, loadMore, moreBusy, moreFailed, retry: () => setAttempt((n) => n + 1) };
}
