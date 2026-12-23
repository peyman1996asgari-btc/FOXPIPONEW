import { useState } from 'react';
import { reportError } from '@/core/errors/report';
import { markItemsRead } from '../alerts.store';
import type { FeedItem } from '../lib/feed';

/** Marks items read and reports whether the server confirmed it. */
export function useMarkRead() {
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const run = async (key: string, items: FeedItem[]) => {
    setBusyKey(key);
    setFailed(false);
    try {
      await markItemsRead(items);
    } catch (error) {
      reportError(error, { moduleId: 'alerts', code: 'ALERT_MARK_READ_FAILED' });
      setFailed(true);
    } finally {
      setBusyKey(null);
    }
  };
  return { busyKey, failed, run };
}
