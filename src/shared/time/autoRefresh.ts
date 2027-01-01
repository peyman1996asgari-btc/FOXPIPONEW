/**
 * Keeps data current without anybody pressing anything: every `everyMs` while the page is visible, and at once
 * when the person comes back to it or the connection returns.
 */
export function autoRefresh(run: () => void, everyMs: number): () => void {
  const now = () => {
    if (document.visibilityState === 'visible') run();
  };
  const timer = setInterval(now, everyMs);
  document.addEventListener('visibilitychange', now);
  window.addEventListener('online', now);
  return () => {
    clearInterval(timer);
    document.removeEventListener('visibilitychange', now);
    window.removeEventListener('online', now);
  };
}
