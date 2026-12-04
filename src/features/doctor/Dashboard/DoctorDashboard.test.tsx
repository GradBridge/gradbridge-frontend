import { screen } from '@testing-library/react';
import { configureAxe } from 'vitest-axe';
import { DEMO, renderApp, setViewport } from '@/test/renderApp';
import { sortByRisk } from './DoctorDashboard';
import type { TeamSummary } from '@/types';

const axe = configureAxe({ rules: { region: { enabled: false } } });
beforeEach(() => setViewport(1280));

describe('Doctor dashboard', () => {
  it('shows four metrics, states the sorting rule and links teams to their detail page', async () => {
    const { container } = await renderApp('/doctor/dashboard', DEMO.doctor);
    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent(/Welcome/);
    expect(screen.getByText('Supervised teams')).toBeInTheDocument();
    expect(screen.getByText('Pending requests')).toBeInTheDocument();
    expect(screen.getByText('Reports to read')).toBeInTheDocument();
    expect(screen.getByText('Reviews waiting')).toBeInTheDocument();
    expect(screen.getByText(/Sorted by risk: Late, then At risk, then On track/)).toBeInTheDocument();
    const link = await screen.findByRole('link', { name: /Team 04 · CareConnect AI/ });
    expect(link).toHaveAttribute('href', '/doctor/projects/team-04');
    expect(await axe(container)).toHaveNoViolations();
  });

  it('sorts late before at risk before on track', () => {
    const t = (teamId: string, health: TeamSummary['health'], overdue: number) =>
      ({ teamId, health, overdue }) as TeamSummary;
    const sorted = sortByRisk([t('a', 'on_track', 0), t('b', 'late', 1), t('c', 'at_risk', 0), t('d', 'late', 3)]);
    expect(sorted.map((x) => x.teamId)).toEqual(['d', 'b', 'c', 'a']);
  });

  it('students cannot open it (Access denied)', async () => {
    await renderApp('/doctor/dashboard', DEMO.student);
    expect(await screen.findByRole('heading', { name: /do not have access/i })).toBeInTheDocument();
  });
});
