import { useEffect } from 'react';
import { Outlet, ScrollRestoration, useMatches } from 'react-router-dom';
import { DevRoleSwitcher } from '@/dev/DevRoleSwitcher';
import { S } from '@/utils/strings';

/** Outermost route element: document title from `handle.title`, scroll restoration, dev tools. */
export function RootLayout() {
  const matches = useMatches();
  const title = [...matches]
    .reverse()
    .map((m) => (m.handle as { title?: string } | undefined)?.title)
    .find(Boolean);
  useEffect(() => {
    document.title = title ? `${title} · ${S.appName}` : S.appName;
  }, [title]);
  return (
    <>
      <Outlet />
      <ScrollRestoration />
      {import.meta.env.DEV && <DevRoleSwitcher />}
    </>
  );
}
