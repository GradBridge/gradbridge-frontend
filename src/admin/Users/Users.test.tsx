import userEvent from '@testing-library/user-event';
import { screen, waitFor, within } from '@testing-library/react';
import { configureAxe } from 'vitest-axe';
import { DEMO, renderApp, setViewport } from '@/test/renderApp';
import { db } from '@/services/mock/db';

const axe = configureAxe({ rules: { region: { enabled: false } } });
const rowsOf = () =>
  within(screen.getByRole('table', { name: 'Accounts' }))
    .getAllByRole('row')
    .slice(1);
const search = () => screen.getByRole('searchbox', { name: 'Search users' });

beforeEach(() => setViewport(1280));

describe('Admin · Users', () => {
  it('lists every account in a paginated table with a status badge, and passes axe', async () => {
    const { container } = await renderApp('/admin/users', DEMO.admin);
    expect(await screen.findByRole('heading', { level: 1, name: 'Users' })).toBeInTheDocument();
    const total = db().users.length;
    expect(await screen.findByText(total === 1 ? '1 user' : `${total} users`)).toBeInTheDocument();
    expect(rowsOf().length).toBe(Math.min(8, total));
    expect(screen.getAllByText(/^(Active|Invited|Suspended)$/).length).toBeGreaterThan(0);
    if (total > 8) {
      const user = userEvent.setup();
      await user.click(screen.getByRole('button', { name: /next/i }));
      await waitFor(() => expect(rowsOf().length).toBe(Math.min(8, total - 8)));
    }
    expect(await axe(container)).toHaveNoViolations();
  });

  it('has no verification or invitation controls', async () => {
    await renderApp('/admin/users', DEMO.admin);
    await screen.findByRole('table', { name: 'Accounts' });
    const main = within(screen.getByRole('main'));
    expect(main.queryByRole('button', { name: /verify|invite|reject/i })).toBeNull();
  });

  it('search and role filter combine, and live in the URL', async () => {
    const user = userEvent.setup();
    const { router } = await renderApp('/admin/users', DEMO.admin);
    await screen.findByRole('table', { name: 'Accounts' });
    const student = db().users.find((u) => u.role === 'student')!;
    const first = student.name.split(' ')[0];

    await user.type(search(), first);
    await waitFor(() => expect(router.state.location.search).toContain('q='));
    expect(await screen.findByText(student.email)).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('Role'), 'company');
    await waitFor(() => expect(router.state.location.search).toContain('role=company'));
    expect(await screen.findByRole('heading', { name: 'No users match' })).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('Role'), 'student');
    expect(await screen.findByText(student.email)).toBeInTheDocument();
    const shownRoles = rowsOf().map((r) => within(r).getAllByRole('cell')[1].textContent);
    expect(new Set(shownRoles)).toEqual(new Set(['Student']));
    expect(
      screen.getByRole('button', { name: `Remove filter: Role: Student` }),
    ).toBeInTheDocument();
  });

  it('reads filters from the URL on load', async () => {
    await renderApp('/admin/users?role=doctor', DEMO.admin);
    await screen.findByRole('table', { name: 'Accounts' });
    expect(screen.getByLabelText('Role')).toHaveValue('doctor');
    const doctors = db().users.filter((u) => u.role === 'doctor').length;
    expect(
      await screen.findByText(doctors === 1 ? '1 user' : `${doctors} users`),
    ).toBeInTheDocument();
  });

  it('empty state has exactly one action, Reset filters, which restores the list', async () => {
    const user = userEvent.setup();
    const { router, container } = await renderApp('/admin/users?q=zzzzzz', DEMO.admin);
    const empty = await screen.findByRole('heading', { name: 'No users match' });
    expect(await axe(container)).toHaveNoViolations();
    const buttons = within(empty.parentElement as HTMLElement).getAllByRole('button');
    expect(buttons).toHaveLength(1);
    await user.click(buttons[0]);
    expect(await screen.findByRole('table', { name: 'Accounts' })).toBeInTheDocument();
    expect(router.state.location.search).toBe('');
  });

  it('is closed to other roles', async () => {
    await renderApp('/admin/users', DEMO.doctor);
    expect(
      await screen.findByRole('heading', { level: 1, name: /do not have access/i }),
    ).toBeInTheDocument();
  });
});
