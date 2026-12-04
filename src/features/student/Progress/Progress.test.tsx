import userEvent from '@testing-library/user-event';
import { screen, within } from '@testing-library/react';
import { configureAxe } from 'vitest-axe';
import { DEMO, renderApp, setViewport } from '@/test/renderApp';

const axe = configureAxe({ rules: { region: { enabled: false } } });

beforeEach(() => setViewport(1280));

describe('Progress: overview', () => {
  it('shows overall %, health in text, overdue count and six phases with their %', async () => {
    const { container } = await renderApp('/student/progress/overview', DEMO.student);
    expect(await screen.findByRole('heading', { level: 1, name: 'Progress' })).toBeInTheDocument();
    expect(await screen.findByText('Late')).toBeInTheDocument();
    expect(screen.getByText(/1 overdue task\b/)).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: 'Overall project progress' })).toHaveAttribute(
      'aria-valuenow',
      '44',
    );
    const expected: Record<string, string> = {
      Proposal: '100',
      SRS: '100',
      Design: '60',
      Implementation: '20',
      Testing: '0',
      Documentation: '40',
    };
    for (const [phase, pct] of Object.entries(expected))
      expect(screen.getByRole('progressbar', { name: `${phase} progress` })).toHaveAttribute(
        'aria-valuenow',
        pct,
      );
    expect(await axe(container)).toHaveNoViolations();
  });

  it('expands a phase to list its tasks with status words', async () => {
    const user = userEvent.setup();
    await renderApp('/student/progress', DEMO.student);
    await user.click(await screen.findByRole('button', { name: /Design tasks \(5\)/ }));
    expect(await screen.findByText('Design the database schema')).toBeVisible();
    expect(screen.getAllByText(/Done/).length).toBeGreaterThan(0);
  });

  it('the workspace overview route shows the same overview', async () => {
    await renderApp('/student/overview', DEMO.student);
    expect(
      await screen.findByRole('progressbar', { name: 'Overall project progress' }),
    ).toBeInTheDocument();
  });

  it('switches tabs and updates the address', async () => {
    const user = userEvent.setup();
    const { router } = await renderApp('/student/progress/overview', DEMO.student);
    await user.click(await screen.findByRole('tab', { name: 'Timeline' }));
    expect(router.state.location.pathname).toBe('/student/progress/timeline');
    expect(await screen.findByRole('region', { name: /Project timeline/ })).toBeInTheDocument();
  });
});

describe('Progress: timeline (Gantt)', () => {
  it('draws phases and task bars with text labels and a Today marker, in its own scroll box', async () => {
    const { container } = await renderApp('/student/progress/timeline', DEMO.student);
    const gantt = await screen.findByRole('region', { name: /Project timeline/ });
    expect(gantt).toHaveAttribute('tabindex', '0');
    for (const phase of ['Proposal', 'SRS', 'Design', 'Implementation', 'Testing', 'Documentation'])
      expect(
        within(gantt).getByRole('heading', { name: new RegExp(`^${phase} · \\d+%`) }),
      ).toBeInTheDocument();
    expect(within(gantt).getByText('Build the chat interface')).toBeInTheDocument();
    expect(within(gantt).getByText('Today')).toBeInTheDocument();
    // every task has a status written next to its bar
    expect(within(gantt).getAllByText(/^(Done|Done late|In progress|To do|Overdue), /).length).toBe(
      18,
    );
    expect(within(gantt).getAllByText(/^Overdue, /)).toHaveLength(1);
    expect(screen.getByText(/Solid = done, striped = in progress/)).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it('on a phone shows phase summaries with expandable tasks instead of the Gantt', async () => {
    setViewport(390);
    await renderApp('/student/progress/timeline', DEMO.student);
    expect(await screen.findByRole('progressbar', { name: 'Design progress' })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: /Project timeline/ })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Design tasks \(5\)/ })).toBeInTheDocument();
  });
});

describe('Progress: participation', () => {
  it('shows a percent bar per student, a breakdown, and shares that sum to 100', async () => {
    const { container } = await renderApp('/student/progress/participation', DEMO.student);
    expect(await screen.findByText('Total: 100%')).toBeInTheDocument();
    const bars = screen.getAllByRole('progressbar', { name: /participation$/ });
    expect(bars).toHaveLength(4);
    const sum = bars.reduce(
      (s: number, b: HTMLElement) => s + Number(b.getAttribute('aria-valuenow')),
      0,
    );
    expect(sum).toBe(100);
    expect(screen.getByText(/Mariam Khaled: 15%/)).toBeInTheDocument();
    expect(screen.getByText(/Nour Hassan \(you\): \d+%/)).toBeInTheDocument();
    expect(
      screen.getAllByText(/tasks? done · \d+ explained submissions? · \d+ messages?/),
    ).toHaveLength(4);
    expect(await axe(container)).toHaveNoViolations();
  });

  it('has the two explanation accordions and no edit controls', async () => {
    const user = userEvent.setup();
    await renderApp('/student/progress/participation', DEMO.student);
    await user.click(await screen.findByRole('button', { name: 'How it is calculated' }));
    expect(await screen.findByText(/Each finished task counts 4 points/)).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Who sees what' }));
    expect(await screen.findByText(/Companies and visitors never see them/)).toBeVisible();
    const main = screen.getByRole('main');
    expect(within(main).queryByRole('textbox')).not.toBeInTheDocument();
    expect(within(main).queryByRole('spinbutton')).not.toBeInTheDocument();
  });
});

describe('Progress: no team', () => {
  it('points a student without a team to the dashboard', async () => {
    await renderApp('/student/progress', DEMO.student2);
    expect(
      await screen.findByRole('heading', { level: 1, name: 'You are not in a team yet' }),
    ).toBeInTheDocument();
  });
});
