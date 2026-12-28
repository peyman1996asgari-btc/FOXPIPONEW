import { useEffect, useState } from 'react';
import { nowMs } from '@/shared/time/clock';
import { getSnapshot } from './sessions';
import { useSettings } from './settings';

/** The current market picture, refreshed every second. */
export function useSnapshot() {
  const settings = useSettings();
  const [now, setNow] = useState(() => nowMs());
  useEffect(() => {
    const timer = setInterval(() => setNow(nowMs()), 1000);
    return () => clearInterval(timer);
  }, []);
  return { settings, snapshot: getSnapshot(now, settings.tz, settings.rules) };
}
