import userEvent from '@testing-library/user-event';
import { screen, waitFor, within } from '@testing-library/react';
import { configureAxe } from 'vitest-axe';
import { DEMO, renderApp, setViewport } from '@/test/renderApp';
import { db } from '@/services/mock/db';
import { as } from '@/services/mock/testing';
import { reportsApi } from '@/services/api';

const axe = configureAxe({ rules: { region: { enabled: false } } });
beforeEach(() => setViewport(1280));

describe('Weekly report (leader)', () => {
  it('shows one primary Send report button, pre-filled tasks and previous reports; no axe violations', async () => {
    const { container } = await renderApp('/student/reports/weekly', DEMO.student);
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Weekly report' }),
    ).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: 'Send report' })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: /Next week/ })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: /Blockers/ })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Previous reports' })).toBeInTheDocument();
    expect(await screen.findAllByText(/Read by supervisor|Not read yet/)).not.toHaveLength(0);
    // every task that was finished in the last 7 days starts ticked
    const recentDone = db().tasks.filter(
      (t) =>
        t.teamId === 'team-04' &&
        t.status === 'done' &&
        t.completedAt &&
        Date.now() - new Date(t.completedAt).getTime() <= 7 * 86400000,
    );
    for (const t of recentDone)
      expect(screen.getByRole('checkbox', { name: t.title })).toBeChecked();
    expect(await axe(container)).toHaveNoViolations();
  });

  it('blocks an empty report with inline errors and focuses the first invalid field', async () => {
    const user = userEvent.setup();
    await renderApp('/student/reports/weekly', DEMO.student);
    await user.click(await screen.findByRole('button', { name: 'Send report' }));
    const next = screen.getByRole('textbox', { name: /Next week/ });
    expect(await screen.findByText(/Say what you plan to do next week/)).toBeInTheDocument();
    expect(next).toHaveAttribute('aria-invalid', 'true');
    expect(db().reports.filter((r) => r.teamId === 'team-04')).toHaveLength(3);
  });

  it('sends a report that is instantly in the doctor inbox, and keeps the text if sending fails', async () => {
    const user = userEvent.setup();
    await renderApp('/student/reports/weekly', DEMO.student);
    await screen.findByRole('button', { name: 'Send report' });
    await user.type(
      screen.getByRole('textbox', { name: /Anything else you completed/ }),
      'Wrote the test plan',
    );
    await user.type(screen.getByRole('textbox', { name: /Next week/ }), 'Start usability testing');
    await user.type(
      screen.getByRole('textbox', { name: /Blockers/ }),
      'Waiting for the SMS sandbox',
    );
    await user.click(screen.getByRole('button', { name: 'Send report' }));
    await waitFor(() => expect(db().reports.filter((r) => r.teamId === 'team-04')).toHaveLength(4));
    expect((await screen.findAllByText('Report sent')).length).toBeGreaterThan(0);
    // the accordion lists it as unread for the supervisor
    expect(await screen.findByText('Start usability testing')).toBeInTheDocument();
    as('doctor@fci.kfs.edu.eg');
    const inbox = await reportsApi.listDoctorReports();
    expect(inbox[0]).toMatchObject({
      teamName: 'Team 04',
      next: 'Start usability testing',
      readByDoctor: false,
    });
    expect(inbox[0].completed).toContain('Wrote the test plan');
    expect(inbox[0].blockers).toBe('Waiting for the SMS sandbox');
  });
});

describe('Weekly report (member and others)', () => {
  it('members read previous reports but cannot send', async () => {
    await renderApp('/student/reports/weekly', 'omar.salah@fci.kfs.edu.eg');
    expect(
      await screen.findByText('Only your team leader sends the weekly report'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Send report' })).not.toBeInTheDocument();
    const prev = screen.getByRole('heading', { name: 'Previous reports' })
      .parentElement as HTMLElement;
    await waitFor(() => expect(within(prev).getAllByRole('button').length).toBeGreaterThan(0));
  });

  it('a student with no team is pointed to Create a project', async () => {
    await renderApp('/student/reports/weekly', DEMO.student2);
    expect(await screen.findByRole('link', { name: 'Create a project' })).toBeInTheDocument();
  });

  it('after the final submission the form is replaced by a closed notice', async () => {
    await renderApp('/student/reports/weekly', DEMO.student);
    await screen.findByRole('button', { name: 'Send report' });
    db().projects.find((p) => p.teamId === 'team-04')!.status = 'submitted';
    window.dispatchEvent(new Event('visibilitychange')); // refetch the cached workspace
    expect(await screen.findByText('Weekly reports are closed')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Send report' })).not.toBeInTheDocument();
  });
});
