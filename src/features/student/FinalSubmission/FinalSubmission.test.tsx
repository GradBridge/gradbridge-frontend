import userEvent from '@testing-library/user-event';
import { screen, waitFor, within } from '@testing-library/react';
import { configureAxe } from 'vitest-axe';
import { DEMO, renderApp, setViewport } from '@/test/renderApp';
import { db } from '@/services/mock/db';
import { projectsApi } from '@/services/api';

const axe = configureAxe({ rules: { region: { enabled: false } } });
const project = () => db().projects.find((p) => p.teamId === 'team-04')!;
beforeEach(() => setViewport(1280));

describe('Final submission (leader)', () => {
  it('shows the phase summary, the open tasks warning and one primary action; no axe violations', async () => {
    const { container } = await renderApp('/student/reports/final', DEMO.student);
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Final submission' }),
    ).toBeInTheDocument();
    const table = await screen.findByRole('table', { name: 'Progress by phase' });
    expect(within(table).getAllByRole('row')).toHaveLength(7); // header + 6 phases
    expect(within(table).getByRole('rowheader', { name: 'Design' })).toBeInTheDocument();
    expect(screen.getByText(/tasks are still open/)).toBeInTheDocument();
    expect(screen.getByText(/Overdue since/)).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Submit final project' })).toHaveLength(1);
    expect(await axe(container)).toHaveNoViolations();
  });

  it('asks for confirmation, then submits: project stays private, doctor and admin are notified', async () => {
    const user = userEvent.setup();
    await renderApp('/student/reports/final', DEMO.student);
    await user.click(await screen.findByRole('button', { name: 'Submit final project' }));
    const dialog = await screen.findByRole('dialog', { name: 'Submit the final project?' });
    expect(within(dialog).getByText(/stays private/)).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Submit final project' }));

    expect(await screen.findByText('Submitted, waiting for the defense')).toBeInTheDocument();
    expect(project()).toMatchObject({ status: 'submitted', privacy: 'private' });
    const titles = db()
      .notifications.filter((n) => n.title.includes('final submission'))
      .map((n) => n.userId);
    expect(titles).toContain('u-dalia');
    expect(titles).toContain('u-admin');
    // cannot submit twice: no button any more, and the service refuses too
    expect(screen.queryByRole('button', { name: 'Submit final project' })).not.toBeInTheDocument();
    await expect(projectsApi.submitFinal(project().id)).rejects.toMatchObject({
      code: 'INVALID_STATE',
    });
  });

  it('cancelling the dialog changes nothing', async () => {
    const user = userEvent.setup();
    await renderApp('/student/reports/final', DEMO.student);
    await user.click(await screen.findByRole('button', { name: 'Submit final project' }));
    await user.click(
      within(await screen.findByRole('dialog')).getByRole('button', { name: 'Cancel' }),
    );
    expect(project().status).toBe('in_progress');
  });

  it('with no tasks the only action is to add tasks', async () => {
    await renderApp('/student/reports/final', DEMO.student);
    await screen.findByRole('button', { name: 'Submit final project' });
    db().tasks = db().tasks.filter((t) => t.teamId !== 'team-04');
    window.dispatchEvent(new Event('visibilitychange'));
    expect(await screen.findByRole('link', { name: 'Add tasks' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Submit final project' })).not.toBeInTheDocument();
  });
});

describe('Final submission (others)', () => {
  it('members only see a read-only summary', async () => {
    await renderApp('/student/reports/final', 'omar.salah@fci.kfs.edu.eg');
    expect(
      await screen.findByText('Only your team leader submits the final project'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Submit final project' })).not.toBeInTheDocument();
    expect(await screen.findByRole('table', { name: 'Progress by phase' })).toBeInTheDocument();
  });

  it('a defended project links to the publish wizard', async () => {
    await renderApp('/student/reports/final', 'omar.salah@fci.kfs.edu.eg');
    await screen.findByRole('table', { name: 'Progress by phase' });
    project().status = 'defended';
    window.dispatchEvent(new Event('visibilitychange'));
    expect(await screen.findByText('Defense recorded')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Continue to publish' })).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Submit final project' })).toBeNull(),
    );
  });

  it('a student with no team is pointed to Create a project', async () => {
    await renderApp('/student/reports/final', DEMO.student2);
    expect(await screen.findByRole('link', { name: 'Create a project' })).toBeInTheDocument();
  });
});
