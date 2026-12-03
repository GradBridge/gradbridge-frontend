import userEvent from '@testing-library/user-event';
import { act, screen, waitFor, within } from '@testing-library/react';
import { configureAxe } from 'vitest-axe';
import { DEMO, renderApp, setViewport } from '@/test/renderApp';
import { db } from '@/services/mock/db';

const axe = configureAxe({ rules: { region: { enabled: false } } });

beforeEach(() => setViewport(1280));

/** Opens /student/team as `email` after putting a join request from student2 into the db. */
async function openTeamWithPending(email: string = DEMO.student) {
  const { router, container } = await renderApp('/about', email);
  const yara = db().users.find((u) => u.email === DEMO.student2)!;
  db().memberships.push({
    id: 'm-test-pending',
    teamId: 'team-04',
    studentId: yara.id,
    state: 'pending',
    isLeader: false,
    joinedAt: new Date().toISOString(),
  });
  await act(async () => {
    await router.navigate('/student/team');
  });
  return { name: yara.name, container };
}

const dialogOf = async () => within(await screen.findByRole('dialog'));

describe('Team: leader view (student@…)', () => {
  it('shows the join code, pending requests count and members with their roles', async () => {
    const { container } = await renderApp('/student/team', DEMO.student);
    expect(await screen.findByRole('heading', { level: 1, name: 'Team' })).toBeInTheDocument();

    const code = db().teams.find((t) => t.id === 'team-04')!.joinCode;
    expect(await screen.findByText(code.code)).toBeInTheDocument();
    expect(screen.getByText('Active')).toBeInTheDocument();
    expect(screen.getByText(/Expires on /)).toBeInTheDocument();
    expect(screen.getByText(/4 of 5 members/)).toBeInTheDocument();

    expect(screen.getByRole('heading', { name: 'Pending requests (0)' })).toBeInTheDocument();
    expect(screen.getByText(/No one is waiting/)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Members (4)' })).toBeInTheDocument();

    const table = screen.getByRole('table', { name: 'Team members' });
    for (const n of ['Nour Hassan', 'Omar Salah', 'Mariam Khaled', 'Youssef Ali'])
      expect(within(table).getByRole('rowheader', { name: new RegExp(n) })).toBeInTheDocument();
    expect(within(table).getByText('(you)')).toBeInTheDocument();
    expect(within(table).getAllByText('Leader')).toHaveLength(1);
    expect(screen.getByRole('main').textContent).not.toMatch(/@fci\.kfs\.edu\.eg/);
    expect(await axe(container)).toHaveNoViolations();
  });

  it('accepting a request moves the student into Members and updates both counts', async () => {
    const user = userEvent.setup();
    const { name } = await openTeamWithPending();
    expect(
      await screen.findByRole('heading', { name: 'Pending requests (1)' }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: `Accept ${name}` }));

    expect(
      await screen.findByRole('heading', { name: 'Pending requests (0)' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Members (5)' })).toBeInTheDocument();
    expect(await screen.findByText(`${name} joined the team`)).toBeInTheDocument(); // toast
    expect(db().memberships.find((m) => m.id === 'm-test-pending')?.state).toBe('active');
  });

  it('rejecting goes through a confirm dialog with a specific verb', async () => {
    const user = userEvent.setup();
    const { name } = await openTeamWithPending();
    await user.click(await screen.findByRole('button', { name: `Reject ${name}` }));

    const dialog = await dialogOf();
    expect(dialog.getByRole('button', { name: 'Reject request' })).toBeInTheDocument();
    await user.click(dialog.getByRole('button', { name: 'Reject request' }));

    expect(
      await screen.findByRole('heading', { name: 'Pending requests (0)' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Members (4)' })).toBeInTheDocument();
    expect(db().memberships.find((m) => m.id === 'm-test-pending')?.state).toBe('rejected');
  });

  it('removing a member asks first, un-assigns their open tasks and updates the count', async () => {
    const user = userEvent.setup();
    await renderApp('/student/team', DEMO.student);
    await user.click(await screen.findByRole('button', { name: 'Actions for Omar Salah' }));
    await user.click(await screen.findByRole('menuitem', { name: /Remove from team/ }));

    const dialog = await dialogOf();
    expect(dialog.getByText(/Their 3 open tasks will become unassigned/)).toBeInTheDocument();
    await user.click(dialog.getByRole('button', { name: 'Remove member' }));

    expect(await screen.findByRole('heading', { name: 'Members (3)' })).toBeInTheDocument();
    expect(screen.queryByRole('rowheader', { name: /Omar Salah/ })).not.toBeInTheDocument();
    const omarTasks = db().tasks.filter((t) => t.teamId === 'team-04' && t.assigneeId === 'u-omar');
    expect(omarTasks.filter((t) => t.status !== 'done')).toHaveLength(0);
  });

  it('cancelling a confirm dialog changes nothing', async () => {
    const user = userEvent.setup();
    await renderApp('/student/team', DEMO.student);
    await user.click(await screen.findByRole('button', { name: 'Actions for Omar Salah' }));
    await user.click(await screen.findByRole('menuitem', { name: /Remove from team/ }));
    await user.click((await dialogOf()).getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(screen.getByRole('heading', { name: 'Members (4)' })).toBeInTheDocument();
  });

  it('the leader row has no actions menu', async () => {
    await renderApp('/student/team', DEMO.student);
    await screen.findByRole('button', { name: 'Actions for Omar Salah' });
    expect(
      screen.queryByRole('button', { name: 'Actions for Nour Hassan' }),
    ).not.toBeInTheDocument();
  });

  it('making someone else leader hands over the leader-only tools', async () => {
    const user = userEvent.setup();
    await renderApp('/student/team', DEMO.student);
    await user.click(await screen.findByRole('button', { name: 'Actions for Mariam Khaled' }));
    await user.click(await screen.findByRole('menuitem', { name: 'Make leader' }));
    await user.click((await dialogOf()).getByRole('button', { name: 'Make leader' }));

    await waitFor(() =>
      expect(screen.queryByRole('heading', { name: 'Join code' })).not.toBeInTheDocument(),
    );
    expect(screen.queryByRole('button', { name: /Actions for/ })).not.toBeInTheDocument();
    expect(db().memberships.find((m) => m.studentId === 'u-mariam')?.isLeader).toBe(true);
  });

  it('renewing the code asks first and replaces the code', async () => {
    const user = userEvent.setup();
    await renderApp('/student/team', DEMO.student);
    const before = db().teams.find((t) => t.id === 'team-04')!.joinCode.code;
    await screen.findByText(before);
    await user.click(screen.getByRole('button', { name: 'Renew code' }));
    await user.click((await dialogOf()).getByRole('button', { name: 'Renew code' }));
    await waitFor(() =>
      expect(db().teams.find((t) => t.id === 'team-04')!.joinCode.code).not.toBe(before),
    );
    expect(await screen.findByText('New join code created')).toBeInTheDocument();
  });

  it('the switch turns the code off and says so in text', async () => {
    const user = userEvent.setup();
    await renderApp('/student/team', DEMO.student);
    const sw = await screen.findByRole('switch', { name: /Accept join requests/ });
    expect(sw).toHaveAttribute('aria-checked', 'true');
    await user.click(sw);
    expect(await screen.findByText('Turned off')).toBeInTheDocument();
    expect(db().teams.find((t) => t.id === 'team-04')!.joinCode.disabled).toBe(true);
  });
});

describe('Team: member view (omar.salah@…) and no team', () => {
  it('a member sees a read-only list: no code, no requests, no actions', async () => {
    const { container } = await renderApp('/student/team', 'omar.salah@fci.kfs.edu.eg');
    expect(await screen.findByRole('heading', { name: 'Members (4)' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Join code' })).not.toBeInTheDocument();
    expect(screen.queryByText(/Pending requests/)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Actions for/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('columnheader', { name: 'Open tasks' })).not.toBeInTheDocument();
    expect(screen.getByText(/Only the team leader can change the team/)).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it('a member does not see pending requests even when one exists', async () => {
    await openTeamWithPending('omar.salah@fci.kfs.edu.eg');
    expect(await screen.findByRole('heading', { name: 'Members (4)' })).toBeInTheDocument();
    expect(screen.queryByText(/Pending requests/)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Accept / })).not.toBeInTheDocument();
  });

  it('a student without a team gets one safe next action', async () => {
    await renderApp('/student/team', DEMO.student2);
    expect(
      await screen.findByRole('heading', { level: 1, name: 'You are not in a team yet' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Go to dashboard' })).toBeInTheDocument();
  });
});
