import { useEffect, useState } from 'react';
import { reportError } from '@/core/errors/report';
import { useSession } from '@/core/session/store';
import { listAll } from '../data/journal.repository';
import type { Entry } from '../data/journal.schemas';

interface State {
  phase: 'loading' | 'failed' | 'ready';
  entries: Entry[];
}

/** All of the person's entries (up to 1000). State is local, so nothing survives a sign-out. */
export function useAllEntries() {
  const session = useSession();
  const userId = session.status === 'authenticated' ? session.user.id : null;
  const [state, setState] = useState<State>({ phase: 'loading', entries: [] });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    setState({ phase: 'loading', entries: [] });
    listAll()
      .then((entries) => current && setState({ phase: 'ready', entries }))
      .catch((error) => {
        reportError(error, { moduleId: 'journal', code: 'JOURNAL_LIST_FAILED' });
        if (current) setState({ phase: 'failed', entries: [] });
      });
    return () => {
      current = false;
    };
  }, [userId, attempt]);

  return { ...state, reload: () => setAttempt((n) => n + 1) };
}
