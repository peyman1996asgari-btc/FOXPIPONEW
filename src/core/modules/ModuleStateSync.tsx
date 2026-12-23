import { useEffect } from 'react';
import { createModuleStateLoader } from './stateLoader';
import { STATUS_POLL_MS, moduleStateStore, startPolling } from './state';

/**
 * Keeps module_state fresh (architecture 9.4): loads once at start, then every 60 seconds while the page is visible,
 * and again when the person comes back to the tab if the last load is older than 60 seconds.
 * A change made by an admin therefore reaches an ordinary person within 60 seconds, or at the next reload.
 * Renders nothing. Without Supabase settings no loader is installed and the app keeps the manifests' default statuses.
 */
export function ModuleStateSync() {
  useEffect(() => {
    const loader = createModuleStateLoader();
    if (!loader) return undefined;
    moduleStateStore.setLoader(loader);
    void moduleStateStore.refresh();

    const stopPolling = startPolling(() => {
      if (document.visibilityState === 'visible') void moduleStateStore.refresh();
    }, STATUS_POLL_MS);
    const onReturn = () => {
      if (document.visibilityState === 'visible') void moduleStateStore.refreshIfStale(STATUS_POLL_MS);
    };
    document.addEventListener('visibilitychange', onReturn);
    window.addEventListener('focus', onReturn);

    return () => {
      stopPolling();
      document.removeEventListener('visibilitychange', onReturn);
      window.removeEventListener('focus', onReturn);
      moduleStateStore.setLoader(null);
    };
  }, []);
  return null;
}
