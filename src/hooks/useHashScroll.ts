import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/** Scrolls to (and focuses) the element named by the URL #hash, on load and whenever the hash changes. */
export function useHashScroll(ready = true) {
  const { hash, pathname } = useLocation();
  useEffect(() => {
    if (!ready || !hash) return;
    const el = document.getElementById(decodeURIComponent(hash.slice(1)));
    if (!el) return;
    if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
    el.scrollIntoView({ block: 'start' });
    el.focus({ preventScroll: true });
  }, [hash, pathname, ready]);
}
