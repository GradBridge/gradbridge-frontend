import userEvent from '@testing-library/user-event';
import { screen, waitFor, within } from '@testing-library/react';
import { configureAxe } from 'vitest-axe';
import { DEMO, renderApp, setViewport } from '@/test/renderApp';
import { db } from '@/services/mock/db';
import { adminApi } from '@/services/api';

const axe = configureAxe({ rules: { region: { enabled: false } } });
const table = () => screen.findByRole('table', { name: 'Projects' });
const bodyRows = (t: HTMLElement) => within(t).getAllByRole('row').slice(1);

beforeEach(() => setViewport(1280));

describe('Admin · Projects', () => {
  it('lists projects of every status (not only published) in pages, and passes axe', async () => {
    const { container } = await renderApp('/admin/projects', DEMO.admin);
    expect(await screen.findByRole('heading', { level: 1, name: 'Projects' })).toBeInTheDocument();
    const total = db().projects.length;
    expect(await screen.findByText(`${total} projects`)).toBeInTheDocument();
    const t = await table();
    expect(bodyRows(t)).toHaveLength(Math.min(8, total));
    // unpublished projects are visible to the college: the filter reaches every stage
    const statuses = new Set(db().projects.map((p) => p.status));
    expect(statuses.has('submitted')).toBe(true);
    expect(statuses.has('in_progress')).toBe(true);
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: /next/i }));
    await waitFor(() =>
      expect(bodyRows(screen.getByRole('table', { name: 'Projects' })).length).toBe(
        Math.min(8, total - 8),
      ),
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it('status filter options carry counts that match the dashboard numbers', async () => {
    await renderApp('/admin/projects', DEMO.admin);
    await table();
    const stats = await adminApi.getStats();
    const select = screen.getByLabelText('Status');
    const labels = within(select)
      .getAllByRole('option')
      .map((o) => o.textContent);
    expect(labels[0]).toBe(`All statuses (${db().projects.length})`);
    const expected: Record<string, string> = {
      'In progress': 'in_progress',
      Submitted: 'submitted',
      Defended: 'defended',
      'Pending approval': 'pending_approval',
      Published: 'published',
      Rejected: 'rejected',
      Withdrawn: 'withdrawn',
    };
    for (const [label, key] of Object.entries(expected)) {
      const n = stats.projectsByStatus[key as keyof typeof stats.projectsByStatus];
      expect(labels).toContain(`${label} (${n})`);
    }
  });

  it('filtering by status shows only those projects, with a removable chip, and syncs to the URL', async () => {
    const user = userEvent.setup();
    const { router } = await renderApp('/admin/projects', DEMO.admin);
    await table();
    await user.selectOptions(screen.getByLabelText('Status'), 'published');
    await waitFor(() => expect(router.state.location.search).toBe('?status=published'));
    const n = db().projects.filter((p) => p.status === 'published').length;
    expect(await screen.findByText(`${n} projects`)).toBeInTheDocument();
    const t = await table();
    for (const row of bodyRows(t)) expect(within(row).getByText('Published')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Remove filter: Status: Published' }));
    expect(await screen.findByText(`${db().projects.length} projects`)).toBeInTheDocument();
  });

  it('reads ?status= from the URL (the dashboard links here)', async () => {
    await renderApp('/admin/projects?status=pending_approval', DEMO.admin);
    const t = await table();
    expect(screen.getByLabelText('Status')).toHaveValue('pending_approval');
    const n = db().projects.filter((p) => p.status === 'pending_approval').length;
    expect(bodyRows(t)).toHaveLength(n);
  });

  it('a status with no projects has an empty state with one action', async () => {
    const user = userEvent.setup();
    const { container } = await renderApp('/admin/projects?status=withdrawn', DEMO.admin);
    const empty = await screen.findByRole('heading', { name: 'No projects with this status' });
    expect(await axe(container)).toHaveNoViolations();
    const buttons = within(empty.parentElement as HTMLElement).getAllByRole('button');
    expect(buttons).toHaveLength(1);
    await user.click(buttons[0]);
    expect(await table()).toBeInTheDocument();
  });

  it('records a defense for a submitted project: validation, what happens next, status, notification', async () => {
    const user = userEvent.setup();
    const { baseElement } = await renderApp('/admin/projects?status=submitted', DEMO.admin);
    const project = db().projects.find((p) => p.status === 'submitted')!;
    await user.click(
      await screen.findByRole('button', { name: `Record defense for ${project.name}` }),
    );
    const sheet = await screen.findByRole('dialog', { name: `Record defense: ${project.name}` });
    const dialog = within(sheet);
    expect(dialog.getByRole('heading', { name: 'What happens next' })).toBeInTheDocument();
    expect(dialog.getAllByRole('listitem').length).toBeGreaterThanOrEqual(4);
    expect(await axe(baseElement)).toHaveNoViolations();

    await user.click(dialog.getByRole('button', { name: 'Record defense' }));
    expect(dialog.getByText('Choose a result.')).toBeInTheDocument();
    expect(dialog.getByText('Add a short note about the defense.')).toBeInTheDocument();

    await user.click(dialog.getByLabelText(/^Passed with notes/));
    await user.type(dialog.getByLabelText(/Notes/), 'Strong demo; tidy the report.');
    await user.click(dialog.getByRole('button', { name: 'Record defense' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(await screen.findByText(`Defense recorded for ${project.name}.`)).toBeInTheDocument();
    expect(db().projects.find((p) => p.id === project.id)!.status).toBe('defended');
    expect(
      db().defenses.some((d) => d.projectId === project.id && d.result === 'passed_with_notes'),
    ).toBe(true);
    expect(db().notifications.some((n) => n.title === 'Your defense result is recorded')).toBe(
      true,
    );
    // the college recording a defense is an admin decision, so it is in Audit / Activity
    expect(db().audit[0]).toMatchObject({ action: 'Recorded defense', target: project.name });
    // the submitted filter is now empty
    expect(
      await screen.findByRole('heading', { name: 'No projects with this status' }),
    ).toBeInTheDocument();
  });

  it('only submitted projects offer Record defense', async () => {
    await renderApp('/admin/projects?status=published', DEMO.admin);
    await table();
    expect(screen.queryAllByRole('button', { name: /^Record defense for/ })).toHaveLength(0);
  });

  it('is closed to other roles', async () => {
    await renderApp('/admin/projects', DEMO.company);
    expect(
      await screen.findByRole('heading', { level: 1, name: /do not have access/i }),
    ).toBeInTheDocument();
  });
});
