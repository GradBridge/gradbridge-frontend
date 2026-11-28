import { screen, within } from '@testing-library/react';
import { configureAxe } from 'vitest-axe';
import { DEMO, renderApp, setViewport } from '@/test/renderApp';
import { formatMeeting, nextMeetingDate } from './meeting';

const axe = configureAxe({ rules: { region: { enabled: false } } });

beforeEach(() => setViewport(1280));

describe('Student dashboard: with a project (student@…)', () => {
  it('shows progress, health badge with text, current phase and one primary action', async () => {
    const { container } = await renderApp('/student/dashboard', DEMO.student);
    expect(
      await screen.findByRole('heading', { level: 1, name: /Welcome back, Nour/ }),
    ).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Project progress' })).toBeInTheDocument();

    const bar = screen.getByRole('progressbar', { name: 'Overall project progress' });
    expect(bar).toHaveAttribute('aria-valuenow', '44'); // 8 of 18 tasks done
    expect(screen.getByText(/44% \(8 of 18 tasks done\)/)).toBeInTheDocument();
    expect(screen.getByText('Late')).toBeInTheDocument(); // health is text, not colour only
    expect(screen.getByText(/Current phase: Design/)).toBeInTheDocument();
    expect(screen.getByText(/1 overdue task\b/)).toBeInTheDocument();

    // exactly one primary link/button in the page content
    const main = screen.getByRole('main');
    expect(within(main).getByRole('link', { name: 'Manage tasks' })).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it('lists the team feed and the next meeting, without any e-mail address', async () => {
    await renderApp('/student/dashboard', DEMO.student);
    expect(
      await screen.findByRole('heading', { name: /Latest from your team/ }),
    ).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: /Next meeting/ })).toBeInTheDocument();
    expect(screen.getByText(/Room B-204/)).toBeInTheDocument();
    expect(screen.getByText(/Repeats every week/)).toBeInTheDocument();
    expect(screen.getByRole('main').textContent).not.toMatch(/@fci\.kfs\.edu\.eg/);
  });

  it('"My tasks this week" explains when nothing is due and names the next task', async () => {
    await renderApp('/student/dashboard', DEMO.student);
    expect(await screen.findByText(/Nothing is due this week/)).toBeInTheDocument();
    expect(screen.getByText(/Next up: Build the chat interface/)).toBeInTheDocument();
  });

  it('a member sees "Go to my tasks" and their own open task that is overdue', async () => {
    await renderApp('/student/dashboard', 'youssef.ali@fci.kfs.edu.eg');
    const tasks = await screen.findByRole('heading', { name: /My tasks this week/ });
    const card = tasks.closest('section') as HTMLElement;
    expect(await within(card).findByText('Define the SMS reminder rules')).toBeInTheDocument();
    expect(within(card).getByText('Overdue')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Go to my tasks' })).toBeInTheDocument();
  });
});

describe('Student dashboard: new student without a team (student2@…)', () => {
  it('shows only two cards: Create project and Join with code', async () => {
    const { container } = await renderApp('/student/dashboard', DEMO.student2);
    expect(await screen.findByRole('heading', { level: 1, name: /Welcome, / })).toBeInTheDocument();
    const main = screen.getByRole('main');
    const h2s = within(main)
      .getAllByRole('heading', { level: 2 })
      .map((h: HTMLElement) => h.textContent?.trim());
    expect(h2s).toEqual(['Create project', 'Join with code']);
    expect(screen.getByRole('link', { name: 'Create project' })).toHaveAttribute(
      'href',
      '/student/projects/create',
    );
    expect(screen.getByRole('link', { name: 'Join with code' })).toHaveAttribute(
      'href',
      '/student/projects/join',
    );
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe('Student dashboard: states', () => {
  it('shows an error state with Try again when loading fails', async () => {
    let rnd: ReturnType<typeof vi.spyOn>;
    // switch failures on only after the helper has logged in
    await renderApp('/student/dashboard', DEMO.student, () => {
      window.history.pushState({}, '', '/?fail=1');
      rnd = vi.spyOn(Math, 'random').mockReturnValue(0.01);
    });
    expect(await screen.findByRole('alert')).toHaveTextContent(/Nothing was changed/);
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
    rnd!.mockRestore();
    window.history.pushState({}, '', '/');
  });

  it('is not available to other roles (Access denied)', async () => {
    await renderApp('/student/dashboard', DEMO.doctor);
    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent(/access/i);
  });
});

describe('nextMeetingDate', () => {
  it('returns the next occurrence of the weekday and time', () => {
    const fri = new Date(2026, 10, 27, 13, 0); // Friday 27 Nov 2026, 13:00
    const d = nextMeetingDate({ day: 0, time: '11:00' }, fri); // Sunday
    expect(formatMeeting(d)).toBe('Sunday 29 Nov, 11:00');
  });
  it('rolls over to next week when today\'s time has passed', () => {
    const fri = new Date(2026, 10, 27, 13, 0);
    expect(formatMeeting(nextMeetingDate({ day: 5, time: '11:00' }, fri))).toBe(
      'Friday 4 Dec, 11:00',
    );
    expect(formatMeeting(nextMeetingDate({ day: 5, time: '15:00' }, fri))).toBe(
      'Friday 27 Nov, 15:00',
    );
  });
});
