import { useEffect, useRef, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { ErrorBoundary } from '@/components/patterns/ErrorBoundary';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { S } from '@/utils/strings';
import { Drawer } from './Drawer';
import { Footer } from './Footer';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';

/**
 * The one shell for every signed-in role and for visitors: skip link, sidebar (rail on tablet, drawer on
 * mobile), top bar, <main>, footer. The sidebar content comes from the current role.
 */
export function AppShell() {
  const [drawer, setDrawer] = useState(false);
  const isMobile = useMediaQuery('(max-width: 599px)');
  const { pathname, hash } = useLocation();
  const main = useRef<HTMLElement>(null);
  const first = useRef(true);

  // new page: close the drawer and move keyboard focus to the content
  useEffect(() => {
    setDrawer(false);
    if (first.current) {
      first.current = false;
      return;
    }
    // a #hash target (e.g. /about#contact) is handled by the page itself
    if (hash) return;
    main.current?.focus({ preventScroll: true });
    window.scrollTo?.(0, 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);
  useEffect(() => {
    if (!isMobile) setDrawer(false);
  }, [isMobile]);

  return (
    <div className="shell">
      <a className="skip-link" href="#main">
        {S.skipToMain}
      </a>
      <aside className="shell-sidebar" aria-label="Sidebar">
        <div className="shell-sidebar-inner">
          <Sidebar />
        </div>
      </aside>
      <Topbar onOpenMenu={() => setDrawer(true)} menuOpen={drawer} />
      <main id="main" ref={main} tabIndex={-1} className="shell-main">
        <div className="container">
          <ErrorBoundary resetKey={pathname}>
            <Outlet />
          </ErrorBoundary>
        </div>
      </main>
      <Footer />
      <Drawer open={drawer && isMobile} onClose={() => setDrawer(false)} label="Menu">
        <Sidebar inDrawer onNavigate={() => setDrawer(false)} />
      </Drawer>
    </div>
  );
}

/** Same shell; the name documents that public pages use it too (visitor sidebar, "Log in" in the top bar). */
export const PublicShell = AppShell;
