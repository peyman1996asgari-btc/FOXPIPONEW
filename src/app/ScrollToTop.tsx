import { useLayoutEffect, useRef } from 'react';
import { useLocation } from 'react-router';

/** Every page or section that is opened starts at its top. Links to a part of a page (#…) keep their target. */
export function ScrollToTop() {
  const { pathname, search, hash, key } = useLocation();
  const last = useRef({ pathname: '', search: '' });
  useLayoutEffect(() => {
    // Changing only a filter or a tab in the address keeps the place.
    const onlySearch = last.current.pathname === pathname && last.current.search !== search;
    last.current = { pathname, search };
    if (!hash) {
      if (!onlySearch) window.scrollTo(0, 0);
      return;
    }
    // The target may belong to a page that is still loading.
    let tries = 40;
    let timer: ReturnType<typeof setTimeout>;
    const seek = () => {
      const target = document.getElementById(hash.slice(1));
      if (target) target.scrollIntoView?.();
      else if (tries-- > 0) timer = setTimeout(seek, 100);
    };
    seek();
    return () => clearTimeout(timer);
  }, [pathname, search, hash, key]);
  useLayoutEffect(() => {
    if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual';
  }, []);
  return null;
}
