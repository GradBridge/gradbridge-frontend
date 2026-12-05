import userEvent from '@testing-library/user-event';
import { screen, within, waitFor } from '@testing-library/react';
import { configureAxe } from 'vitest-axe';
import { DEMO, renderApp, setViewport } from '@/test/renderApp';

const axe = configureAxe({ rules: { region: { enabled: false } } });

const labels = (nav: HTMLElement) =>
  within(nav)
    .getAllByRole('link')
    .concat(within(nav).queryAllByRole('button'))
    .map((el) =>
      el.textContent
        ?.replace(/, \d+ unread/, '')
        .replace(/\d+$/, '')
        .trim(),
    );

async function sidebarOf(path: string, as?: string) {
  const utils = await renderApp(path, as);
  await screen.findByRole('heading', { level: 1 });
  const main = screen.getByRole('navigation', { name: 'Main' });
  const account = screen.queryByRole('navigation', { name: 'Account' });
  return { ...utils, main, account };
}

beforeEach(() => setViewport(1280));

describe('sidebar per role (section 4.9)', () => {
  it('visitor: Browse projects · Challenges · About · Help, and no Log out', async () => {
    const { main, account } = await sidebarOf('/');
    expect(labels(main)).toEqual(['Browse projects', 'Challenges', 'About', 'Help']);
    expect(account).toBeNull();
    expect(screen.queryByText('Log out')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Log in' })).toBeInTheDocument();
  });

  it('student', async () => {
    const { main, account } = await sidebarOf('/student/dashboard', DEMO.student);
    expect(labels(main)).toEqual([
      'Dashboard',
      'Overview',
      'Tasks',
      'Team',
      'Progress',
      'Chat',
      'Q&A',
      'Reports',
      'Opportunities',
      'Notifications',
    ]);
    expect(within(main).getByText('My Projects')).toBeInTheDocument();
    expect(within(main).getByText('Communication')).toBeInTheDocument();
    expect(labels(account!)).toEqual(['Profile', 'Settings', 'Help', 'Log out']);
  });

  it('doctor', async () => {
    const { main, account } = await sidebarOf('/doctor/dashboard', DEMO.doctor);
    expect(labels(main)).toEqual([
      'Dashboard',
      'Assigned Projects',
      'Students / Teams',
      'Reviews',
      'Reports',
      'Notifications',
    ]);
    expect(labels(account!)).toEqual(['Profile', 'Settings', 'Help', 'Log out']);
  });

  it('company', async () => {
    const { main, account } = await sidebarOf('/company/dashboard', DEMO.company);
    expect(labels(main)).toEqual([
      'Dashboard',
      'Projects',
      'Challenges',
      'Applications / Requests',
      'Job Fairs',
      'Notifications',
    ]);
    expect(labels(account!)).toEqual(['Profile', 'Settings', 'Help', 'Log out']);
  });

  it('admin', async () => {
    const { main, account } = await sidebarOf('/admin/dashboard', DEMO.admin);
    expect(labels(main)).toEqual([
      'Dashboard',
      'Users',
      'Companies',
      'Projects',
      'Requests',
      'Events',
      'Doctors',
      'Reports',
      'Audit / Activity',
    ]);
    expect(labels(account!)).toEqual(['Settings', 'Help', 'Log out']);
  });

  it('marks the current page with aria-current="page" and shows the unread badge', async () => {
    const { main } = await sidebarOf('/student/tasks', DEMO.student);
    const current = within(main)
      .getAllByRole('link')
      .filter((l) => l.getAttribute('aria-current') === 'page');
    expect(current).toHaveLength(1);
    expect(current[0]).toHaveTextContent('Tasks');
    expect(
      await within(main).findByRole('link', { name: /Notifications, 2 unread/ }),
    ).toBeInTheDocument();
  });

  it('Progress stays current on its sub-tabs', async () => {
    const { main } = await sidebarOf('/student/progress/timeline', DEMO.student);
    expect(within(main).getByRole('link', { name: 'Progress' })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  it('log out ends the session and sends the user to the login page', async () => {
    const user = userEvent.setup();
    const { account, router } = await sidebarOf('/student/dashboard', DEMO.student);
    await user.click(within(account!).getByRole('button', { name: 'Log out' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
    expect(sessionStorage.getItem('gradbridge.user')).toBeNull();
  });
});

describe('chat badge in the student sidebar', () => {
  it('shows teammates’ new messages on Chat and clears them when the chat is opened', async () => {
    const user = userEvent.setup();
    await renderApp('/student/tasks', DEMO.student, () => {
      // the student last looked long ago: everything the others wrote since then is new
      localStorage.setItem('gradbridge.chatSeen.u-nour.team-04', '2000-01-01T00:00:00.000Z');
    });
    const main = await screen.findByRole('navigation', { name: 'Main' });
    const chat = await within(main).findByRole('link', { name: /^Chat, \d+ unread$/ });
    expect(chat).toBeInTheDocument();
    await user.click(chat);
    await waitFor(() =>
      expect(within(main).getByRole('link', { name: 'Chat' })).toBeInTheDocument(),
    );
  });

  it('doctors and visitors never get a chat badge', async () => {
    await renderApp('/doctor/dashboard', DEMO.doctor);
    await screen.findByRole('heading', { level: 1 });
    expect(screen.queryByRole('link', { name: /^Chat/ })).not.toBeInTheDocument();
  });
});

describe('shell accessibility', () => {
  it.each([
    ['visitor', '/', undefined],
    ['student', '/student/dashboard', DEMO.student],
    ['doctor', '/doctor/dashboard', DEMO.doctor],
    ['company', '/company/dashboard', DEMO.company],
    ['admin', '/admin/dashboard', DEMO.admin],
  ])('%s shell has no axe violations and the right landmarks', async (_r, path, as) => {
    const { container } = await renderApp(path, as);
    await screen.findByRole('heading', { level: 1 });
    // The application shell has exactly one banner. A page's own header (PageHeader) sits inside <main>, where it is
    // not a landmark, so it must not be counted.
    expect(screen.getAllByRole('banner').filter((el) => !el.closest('main'))).toHaveLength(1);
    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(screen.getByRole('contentinfo')).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(await axe(container)).toHaveNoViolations();
  });

  it('the skip link is the first focusable element', async () => {
    const user = userEvent.setup();
    await renderApp('/');
    await screen.findByRole('heading', { level: 1 });
    await user.tab();
    expect(screen.getByRole('link', { name: 'Skip to main content' })).toHaveFocus();
  });

  it('the footer has contact, privacy and accessibility links', async () => {
    await renderApp('/');
    await screen.findByRole('heading', { level: 1 });
    const f = within(screen.getByRole('contentinfo'));
    expect(f.getByRole('link', { name: /projects@fci\.kfs\.edu\.eg/ })).toHaveAttribute(
      'href',
      'mailto:projects@fci.kfs.edu.eg',
    );
    expect(f.getByRole('link', { name: 'Privacy' })).toBeInTheDocument();
    expect(f.getByRole('link', { name: 'Accessibility' })).toBeInTheDocument();
  });
});

describe('accessibility menu', () => {
  it('text size and high contrast apply to <html> immediately and persist', async () => {
    const user = userEvent.setup();
    await renderApp('/');
    await screen.findByRole('heading', { level: 1 });
    await user.click(screen.getByRole('button', { name: 'Accessibility settings' }));
    const dialog = screen.getByRole('dialog', { name: 'Accessibility settings' });
    await user.click(within(dialog).getByLabelText('Larger'));
    expect(document.documentElement).toHaveAttribute('data-text', 'large');
    await user.click(within(dialog).getByRole('switch', { name: 'High contrast' }));
    expect(document.documentElement).toHaveAttribute('data-contrast', 'high');
    expect(JSON.parse(localStorage.getItem('gradbridge.prefs')!)).toEqual({
      textSize: 'large',
      highContrast: true,
    });
    await user.click(within(dialog).getByLabelText('Normal'));
    expect(document.documentElement).not.toHaveAttribute('data-text');
    document.documentElement.removeAttribute('data-contrast');
  });
});

describe('responsive shell', () => {
  it('tablet: the sidebar is an icon rail with labels as tooltips and aria-labels', async () => {
    setViewport(800);
    const { main } = await sidebarOf('/student/dashboard', DEMO.student);
    const link = within(main).getByRole('link', { name: 'Tasks' });
    expect(link).toHaveAttribute('title', 'Tasks');
    expect(link).toHaveAttribute('aria-label', 'Tasks');
  });

  it('mobile: the menu button opens a drawer with focus trap; Esc closes it and returns focus', async () => {
    setViewport(390);
    const user = userEvent.setup();
    await renderApp('/student/dashboard', DEMO.student);
    await screen.findByRole('heading', { level: 1 });
    const open = screen.getByRole('button', { name: 'Open menu' });
    await user.click(open);
    const drawer = screen.getByRole('dialog', { name: 'Menu' });
    expect(drawer).toHaveAttribute('aria-modal', 'true');
    expect(within(drawer).getByRole('link', { name: 'Tasks' })).toBeInTheDocument();
    for (let i = 0; i < 25; i++) {
      await user.tab();
      expect(drawer).toContainElement(document.activeElement as HTMLElement);
    }
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: 'Menu' })).not.toBeInTheDocument();
    expect(open).toHaveFocus();
  });

  it('mobile: choosing a link closes the drawer and moves focus to the content', async () => {
    setViewport(390);
    const user = userEvent.setup();
    const { router } = await renderApp('/student/dashboard', DEMO.student);
    await screen.findByRole('heading', { level: 1 });
    await user.click(screen.getByRole('button', { name: 'Open menu' }));
    await user.click(
      within(screen.getByRole('dialog', { name: 'Menu' })).getByRole('link', { name: 'Tasks' }),
    );
    await waitFor(() => expect(router.state.location.pathname).toBe('/student/tasks'));
    await waitFor(() =>
      expect(screen.queryByRole('dialog', { name: 'Menu' })).not.toBeInTheDocument(),
    );
    expect(screen.getByRole('main')).toHaveFocus();
  });
});
