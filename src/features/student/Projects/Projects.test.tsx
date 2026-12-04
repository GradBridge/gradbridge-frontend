import userEvent from '@testing-library/user-event';
import { screen, waitFor } from '@testing-library/react';
import { configureAxe } from 'vitest-axe';
import { DEMO, renderApp, setViewport } from '@/test/renderApp';
import { db } from '@/services/mock/db';

const axe = configureAxe({ rules: { region: { enabled: false } } });

beforeEach(() => setViewport(1280));

const team04 = () => db().teams.find((t) => t.id === 'team-04')!;

describe('Create project (student2@…, no team)', () => {
  it('shows the form with visible labels and no a11y violations', async () => {
    const { container } = await renderApp('/student/projects/create', DEMO.student2);
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Create a project' }),
    ).toBeVisible();
    for (const label of [/^Project name/, /^Field/, /^Supervising doctor/, /^Short description/])
      expect(screen.getByLabelText(label)).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it('each missing field gets its own inline message and focus goes to the first invalid one', async () => {
    const user = userEvent.setup();
    await renderApp('/student/projects/create', DEMO.student2);
    await screen.findByLabelText(/^Project name/);
    await user.type(screen.getByLabelText(/^Project name/), 'ab');
    await user.click(screen.getByRole('button', { name: 'Create project' }));

    const name = screen.getByLabelText(/^Project name/);
    expect(
      await screen.findByText(/Project name must be at least 3 characters/),
    ).toBeInTheDocument();
    expect(screen.getByText('Choose a field.')).toBeInTheDocument();
    expect(screen.getByText('Choose a supervising doctor.')).toBeInTheDocument();
    expect(name).toHaveAttribute('aria-invalid', 'true');
    expect(name).toHaveAccessibleDescription(/at least 3 characters/);
    expect(name).toHaveFocus();
    expect(name).toHaveValue('ab'); // valid input is never cleared on error
  });

  it('creates a private project, makes the student leader and shows the join code', async () => {
    const user = userEvent.setup();
    await renderApp('/student/projects/create', DEMO.student2);
    await screen.findByLabelText(/^Project name/);
    await user.type(screen.getByLabelText(/^Project name/), 'Campus Parking Finder');
    await user.selectOptions(screen.getByLabelText(/^Field/), 'IoT');
    await user.selectOptions(screen.getByLabelText(/^Supervising doctor/), 'u-dalia');
    await user.click(screen.getByRole('button', { name: 'Create project' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Your project is created' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Supervision request sent to Dr. Dalia Ibrahim')).toBeInTheDocument();
    const created = db().projects.find((p) => p.name === 'Campus Parking Finder')!;
    expect(created.status).toBe('in_progress');
    expect(created.privacy).toBe('private');
    const team = db().teams.find((t) => t.id === created.teamId)!;
    expect(screen.getByText(team.joinCode.code)).toBeInTheDocument();
    expect(screen.getByText(/Expires on /)).toBeInTheDocument();
    expect(screen.getByText('Up to 5 members per team')).toBeInTheDocument();
    expect(db().memberships.find((m) => m.teamId === team.id)?.isLeader).toBe(true);
    // the success view stays even though the workspace now has a project
    await waitFor(() =>
      expect(screen.queryByText(/cannot create a project/)).not.toBeInTheDocument(),
    );
  });
});

describe('Create project: blocked states', () => {
  it('a student with an active project is blocked with an explanation', async () => {
    await renderApp('/student/projects/create', DEMO.student);
    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'You cannot create a project right now',
      }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Team 04 · CareConnect AI/)).toBeInTheDocument();
    expect(screen.queryByLabelText(/^Project name/)).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Go to dashboard' })).toHaveAttribute(
      'href',
      '/student/dashboard',
    );
  });
});

describe('Join team', () => {
  const submit = async (code: string) => {
    const user = userEvent.setup();
    await screen.findByLabelText(/^Team code/);
    if (code) await user.type(screen.getByLabelText(/^Team code/), code);
    await user.click(screen.getByRole('button', { name: 'Send join request' }));
  };

  it('an empty code asks for the code and keeps focus on the field', async () => {
    await renderApp('/student/projects/join', DEMO.student2);
    await submit('');
    expect(await screen.findByText('Enter the team code.')).toBeInTheDocument();
    expect(screen.getByLabelText(/^Team code/)).toHaveFocus();
  });

  it('an unknown code says the team was not found', async () => {
    await renderApp('/student/projects/join', DEMO.student2);
    await submit('ZZZZZZ');
    expect(await screen.findByText(/We could not find a team with this code/)).toBeInTheDocument();
    expect(screen.getByLabelText(/^Team code/)).toHaveValue('ZZZZZZ');
  });

  it('an expired code has its own message', async () => {
    await renderApp('/student/projects/join', DEMO.student2);
    team04().joinCode.expiresAt = new Date(Date.now() - 86400000).toISOString();
    await submit(team04().joinCode.code);
    expect(await screen.findByText(/This code has expired/)).toBeInTheDocument();
  });

  it('a code the leader turned off has its own message', async () => {
    await renderApp('/student/projects/join', DEMO.student2);
    team04().joinCode.disabled = true;
    await submit(team04().joinCode.code);
    expect(await screen.findByText(/turned off by the team leader/)).toBeInTheDocument();
  });

  it('a full team has its own message', async () => {
    await renderApp('/student/projects/join', DEMO.student2);
    team04().joinCode.maxSize = 4; // Team 04 already has 4 members
    await submit(team04().joinCode.code);
    expect(await screen.findByText(/This team is full \(4 members\)/)).toBeInTheDocument();
  });

  it('a valid code (any letter case) shows "Waiting for the leader\'s approval"', async () => {
    await renderApp('/student/projects/join', DEMO.student2);
    await submit(team04().joinCode.code.toLowerCase());
    expect(
      await screen.findByRole('heading', { level: 1, name: "Waiting for the leader's approval" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Your request to join Team 04 was sent/)).toBeInTheDocument();
    expect(db().memberships.some((m) => m.teamId === 'team-04' && m.state === 'pending')).toBe(
      true,
    );
  });

  it('a student with an active project is blocked from the join page too', async () => {
    const { container } = await renderApp('/student/projects/join', DEMO.student);
    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'You cannot join another team right now',
      }),
    ).toBeInTheDocument();
    expect(screen.queryByLabelText(/^Team code/)).not.toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it('the join form has no a11y violations', async () => {
    const { container } = await renderApp('/student/projects/join', DEMO.student2);
    await screen.findByLabelText(/^Team code/);
    expect(await axe(container)).toHaveNoViolations();
  });
});
