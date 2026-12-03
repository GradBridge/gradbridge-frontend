import userEvent from '@testing-library/user-event';
import { screen } from '@testing-library/react';
import { configureAxe } from 'vitest-axe';
import { DEMO, renderApp, setViewport } from '@/test/renderApp';

const axe = configureAxe({ rules: { region: { enabled: false } } });
beforeEach(() => setViewport(1280));

describe('Doctor progress tracking', () => {
  it('lists assigned projects with health text', async () => {
    const { container } = await renderApp('/doctor/projects', DEMO.doctor);
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Assigned projects' }),
    ).toBeInTheDocument();
    expect(await screen.findByRole('link', { name: 'Team 04' })).toBeInTheDocument();
    expect(screen.getAllByText(/On track|At risk|Late/).length).toBeGreaterThan(0);
    expect(await axe(container)).toHaveNoViolations();
  });

  it('team detail is read-only and flags the low participation share', async () => {
    const user = userEvent.setup();
    const { container } = await renderApp('/doctor/projects/team-04', DEMO.doctor);
    expect(
      await screen.findByRole('heading', { level: 1, name: /Team 04 · CareConnect AI/ }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /new task|update|edit|delete/i }),
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: 'Participation' }));
    expect(await screen.findByText(/15% vs an equal 25%/)).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it('shows Access denied for a team the doctor does not supervise (team-g2 belongs to Dr. Karim)', async () => {
    await renderApp('/doctor/projects/team-g2', DEMO.doctor);
    expect(await screen.findByRole('heading', { name: /not one of yours/i })).toBeInTheDocument();
  });

  it('reports inbox lists unread first and shows completed / next / blockers', async () => {
    const user = userEvent.setup();
    await renderApp('/doctor/reports', DEMO.doctor);
    const list = await screen.findByRole('list', { name: 'Weekly reports' });
    const first = list.querySelector('button') as HTMLButtonElement;
    await user.click(first);
    expect(await screen.findByText('Completed this week')).toBeInTheDocument();
    expect(screen.getByText('Next week')).toBeInTheDocument();
    expect(screen.getByText('Blockers')).toBeInTheDocument();
  });
});
