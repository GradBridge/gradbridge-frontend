import userEvent from '@testing-library/user-event';
import { screen, waitFor, within } from '@testing-library/react';
import { configureAxe } from 'vitest-axe';
import { db } from '@/services/mock/db';
import { DEMO, renderApp } from '@/test/renderApp';

const axe = configureAxe({ rules: { region: { enabled: false } } });
/** The bell (top bar) and the sidebar item both carry the unread count. */
const bellLinks = (name: string) => screen.findAllByRole('link', { name });
const items = () =>
  within(screen.getByRole('list', { name: 'Notifications' })).getAllByRole('listitem');

describe('Notifications', () => {
  it('lists the user’s notifications with unread marked in text, and has no violations', async () => {
    const { container } = await renderApp('/notifications', DEMO.student);
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Notifications' }),
    ).toBeInTheDocument();
    expect(await screen.findByText('You have 2 unread notifications.')).toBeInTheDocument();
    expect(items()).toHaveLength(5);
    expect(screen.getAllByText('Unread')).toHaveLength(2);
    expect(screen.getByRole('link', { name: 'Dr. Dalia read your weekly report' })).toHaveAttribute(
      'href',
      '/student/reports/weekly',
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it('only shows the signed-in user’s notifications', async () => {
    await renderApp('/notifications', DEMO.doctor);
    await screen.findByRole('list', { name: 'Notifications' });
    expect(screen.getByText('2 supervision requests are waiting')).toBeInTheDocument();
    expect(screen.queryByText('Dr. Dalia read your weekly report')).not.toBeInTheDocument();
  });

  it('marks one as read and as unread, updating the counts and the bell', async () => {
    const user = userEvent.setup();
    await renderApp('/notifications', DEMO.student);
    await screen.findByText('You have 2 unread notifications.');
    expect(await bellLinks('Notifications, 2 unread')).toHaveLength(2);
    await user.click(
      screen.getByRole('button', { name: /Mark as read: Dr. Dalia read your weekly report/ }),
    );
    expect(await screen.findByText('You have 1 unread notification.')).toBeInTheDocument();
    await waitFor(async () => expect(await bellLinks('Notifications, 1 unread')).toHaveLength(2));
    await user.click(
      screen.getByRole('button', { name: /Mark as unread: Dr. Dalia read your weekly report/ }),
    );
    expect(await screen.findByText('You have 2 unread notifications.')).toBeInTheDocument();
  });

  it('Mark all as read clears the unread count and the badge, then disables itself', async () => {
    const user = userEvent.setup();
    await renderApp('/notifications', DEMO.student);
    await screen.findByText('You have 2 unread notifications.');
    await user.click(screen.getByRole('button', { name: 'Mark all as read' }));
    expect(await screen.findByText('You have no unread notifications.')).toBeInTheDocument();
    expect(screen.queryByText('Unread')).not.toBeInTheDocument();
    expect(await screen.findByText('2 notifications marked as read.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Mark all as read' })).toBeDisabled();
    await waitFor(async () => expect(await bellLinks('Notifications')).toHaveLength(2));
  });

  it('filters by unread and by type, and offers one way back from an empty result', async () => {
    const user = userEvent.setup();
    await renderApp('/notifications', DEMO.student);
    await screen.findByRole('list', { name: 'Notifications' });
    await user.click(screen.getByLabelText(/Unread \(2\)/));
    expect(items()).toHaveLength(2);
    await user.selectOptions(screen.getByLabelText('Type'), 'event');
    const empty = await screen.findByRole('heading', { name: 'No notifications match' });
    const buttons = within(empty.parentElement as HTMLElement).getAllByRole('button');
    expect(buttons).toHaveLength(1);
    await user.click(buttons[0]);
    expect(items()).toHaveLength(5);
  });

  it('unread filter with nothing unread says you are all caught up', async () => {
    const user = userEvent.setup();
    await renderApp('/notifications', DEMO.student);
    await screen.findByRole('list', { name: 'Notifications' });
    await user.click(screen.getByLabelText(/Unread \(2\)/));
    await user.click(screen.getByRole('button', { name: 'Mark all as read' }));
    expect(
      await screen.findByRole('heading', { name: 'You are all caught up' }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Show all notifications' }));
    expect(items()).toHaveLength(5);
  });

  it('following a notification link marks it read', async () => {
    const user = userEvent.setup();
    const { router } = await renderApp('/notifications', DEMO.student);
    await screen.findByRole('list', { name: 'Notifications' });
    await user.click(screen.getByRole('link', { name: 'Dr. Dalia read your weekly report' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/student/reports/weekly'));
    await waitFor(() =>
      expect(db().notifications.find((n) => n.title.startsWith('Dr. Dalia read'))?.read).toBe(true),
    );
  });

  it('empty state when there are no notifications at all', async () => {
    const { container } = await renderApp('/notifications', DEMO.student, () => {
      db().notifications = [];
    });
    expect(
      await screen.findByRole('heading', { name: 'No notifications yet' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Mark all as read' })).toBeDisabled();
    expect(await axe(container)).toHaveNoViolations();
  });

  it('error state offers Try again', async () => {
    let rnd: ReturnType<typeof vi.spyOn>;
    await renderApp('/notifications', DEMO.student, () => {
      // switch failures on only after the login step of the helper
      window.history.pushState({}, '', '/?fail=1');
      rnd = vi.spyOn(Math, 'random').mockReturnValue(0.01);
    });
    expect(await screen.findByText(/Nothing was changed/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
    rnd!.mockRestore();
    window.history.pushState({}, '', '/');
  });

  it('visitors are sent to log in', async () => {
    const { router } = await renderApp('/notifications');
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
  });
});
