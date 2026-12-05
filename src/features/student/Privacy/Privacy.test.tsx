import userEvent from '@testing-library/user-event';
import { screen, waitFor, within } from '@testing-library/react';
import { configureAxe } from 'vitest-axe';
import { DEMO, renderApp, setViewport } from '@/test/renderApp';
import { db, getMockSession, setMockSession } from '@/services/mock/db';
import { projectsApi } from '@/services/api';
import { as } from '@/services/mock/testing';

const axe = configureAxe({ rules: { region: { enabled: false } } });
const project = () => db().projects.find((p) => p.teamId === 'team-04')!;
beforeEach(() => setViewport(1280));

const refetch = () => window.dispatchEvent(new Event('visibilitychange'));

function defend() {
  project().status = 'defended';
  project().privacy = 'college_only';
  refetch();
}
/** Published projects leave the active workspace; the student gets a notification with the link. */
function publish(privacy: 'public' | 'private' = 'public') {
  Object.assign(project(), { status: 'published', privacy, publishedAt: new Date().toISOString() });
  db().notifications.push({
    id: 'n-pub',
    userId: 'u-nour',
    type: 'review',
    title: 'Your project is published',
    body: project().name,
    link: `/projects/${project().id}`,
    read: false,
    createdAt: new Date().toISOString(),
  });
  refetch();
}
/** Is the project in the public list for another student right now? */
async function listedForOthers() {
  const me = getMockSession();
  as('student2@fci.kfs.edu.eg');
  const res = await projectsApi.listProjects({ pageSize: 100 });
  setMockSession(me);
  return res.items.some((p) => p.id === project().id);
}

describe('Privacy settings', () => {
  it('before the defense it explains that privacy opens later', async () => {
    await renderApp('/student/privacy', DEMO.student);
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Privacy settings' }),
    ).toBeInTheDocument();
    expect(await screen.findByText('Privacy settings open after your defense')).toBeInTheDocument();
    expect(screen.queryByRole('radio')).not.toBeInTheDocument();
  });

  it('shows the current level as text, four options, and Save only after a change; no axe violations', async () => {
    const user = userEvent.setup();
    const { container } = await renderApp('/student/privacy', DEMO.student);
    await screen.findByText('Privacy settings open after your defense');
    defend();
    expect(await screen.findByText('Current level')).toBeInTheDocument();
    expect(screen.getByText('College only.')).toBeInTheDocument();
    expect(screen.getAllByRole('radio')).toHaveLength(4);
    expect(screen.getByRole('radio', { name: /College only/ })).toBeChecked();
    const save = screen.getByRole('button', { name: 'Save privacy level' });
    expect(save).toBeDisabled();
    await user.click(screen.getByRole('radio', { name: /Private/ }));
    expect(save).toBeEnabled();
    await user.click(save);
    await waitFor(() => expect(project().privacy).toBe('private'));
    expect(await screen.findByText('Private.')).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it('a published project is found, and a privacy change reaches the public list immediately', async () => {
    const user = userEvent.setup();
    await renderApp('/student/privacy', DEMO.student);
    await screen.findByText('Privacy settings open after your defense');
    publish('public');
    expect(await screen.findByText('Public.')).toBeInTheDocument();
    expect(screen.getByText(/Changes apply immediately/)).toBeInTheDocument();
    expect(await listedForOthers()).toBe(true);

    await user.click(screen.getByRole('radio', { name: /Private/ }));
    await user.click(screen.getByRole('button', { name: 'Save privacy level' }));
    await waitFor(() => expect(project().privacy).toBe('private'));
    expect(await listedForOthers()).toBe(false);
  });

  it('withdrawing asks first, then removes the project from public lists and keeps the confirmation', async () => {
    const user = userEvent.setup();
    await renderApp('/student/privacy', DEMO.student);
    await screen.findByText('Privacy settings open after your defense');
    publish('public');
    await screen.findByText('Public.');

    await user.click(screen.getByRole('button', { name: 'Withdraw project' }));
    const dialog = await screen.findByRole('dialog', { name: 'Withdraw this project?' });
    expect(within(dialog).getByRole('button', { name: 'Cancel' })).toHaveFocus();
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(project().status).toBe('published');

    await user.click(screen.getByRole('button', { name: 'Withdraw project' }));
    const again = await screen.findByRole('dialog', { name: 'Withdraw this project?' });
    await user.click(within(again).getByRole('button', { name: 'Withdraw project' }));
    expect((await screen.findAllByText('Project withdrawn')).length).toBeGreaterThan(0);
    expect(project().status).toBe('withdrawn');
    expect(await listedForOthers()).toBe(false);
    expect(
      db().notifications.some((n) => n.title === 'Project withdrawn' && n.userId === 'u-dalia'),
    ).toBe(true);
    // still shown after the workspace forgets the project
    await waitFor(() => expect(screen.queryByRole('radio')).not.toBeInTheDocument());
    expect(screen.getAllByText('Project withdrawn').length).toBeGreaterThan(0);
  });

  it('members can read the level but not change it or withdraw', async () => {
    await renderApp('/student/privacy', 'omar.salah@fci.kfs.edu.eg');
    await screen.findByText('Privacy settings open after your defense');
    defend();
    expect(await screen.findByText('Only your team leader can change this')).toBeInTheDocument();
    expect(screen.queryByRole('radio')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Withdraw project' })).not.toBeInTheDocument();
  });

  it('a student with no project is pointed to Create a project', async () => {
    await renderApp('/student/privacy', DEMO.student2);
    expect(await screen.findByText('No project to manage')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Create a project' })).toBeInTheDocument();
  });
});
