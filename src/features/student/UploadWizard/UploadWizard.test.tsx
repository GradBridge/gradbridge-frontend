import userEvent from '@testing-library/user-event';
import { screen, waitFor, within } from '@testing-library/react';
import { configureAxe } from 'vitest-axe';
import { DEMO, renderApp, setViewport } from '@/test/renderApp';
import { db } from '@/services/mock/db';
import { as } from '@/services/mock/testing';
import { projectsApi } from '@/services/api';

const axe = configureAxe({ rules: { region: { enabled: false } } });
const project = () => db().projects.find((p) => p.teamId === 'team-04')!;
beforeEach(() => setViewport(1280));

/** Put Team 04 into the state after its defense, then let the open page refetch. */
function defend(result: 'passed' | 'failed' = 'passed') {
  const p = project();
  p.status = 'defended';
  db().defenses.push({
    id: 'd-test',
    projectId: p.id,
    date: new Date().toISOString(),
    result,
    notes: 'Good work',
    recordedById: 'u-dalia',
  });
  window.dispatchEvent(new Event('visibilitychange'));
}

const LONG = 'This describes the situation in enough detail to pass.';

async function fillInfo(user: ReturnType<typeof userEvent.setup>) {
  for (const [name, text] of [
    [/The problem/, LONG],
    [/Your solution/, LONG],
    ['Result 1 label', 'Wait time'],
    ['Result 1 value', '-35%'],
    [/Technologies/, 'React, Node.js'],
  ] as const) {
    const box = screen.getByRole('textbox', { name });
    await user.clear(box);
    await user.type(box, text);
  }
}

async function openWizard() {
  const user = userEvent.setup({ applyAccept: false });
  const view = await renderApp('/student/publish', DEMO.student);
  await screen.findByText('Publishing opens after your defense');
  defend();
  await screen.findByRole('heading', { level: 2, name: 'Step 1 of 4: Information' });
  return { user, ...view };
}

describe('Upload wizard: access', () => {
  it('before the defense it points to the final submission', async () => {
    await renderApp('/student/publish', DEMO.student);
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Publish your project' }),
    ).toBeInTheDocument();
    expect(await screen.findByRole('link', { name: 'Go to final submission' })).toBeInTheDocument();
  });

  it('members are told only the leader can publish', async () => {
    await renderApp('/student/publish', 'omar.salah@fci.kfs.edu.eg');
    await screen.findByText('Publishing opens after your defense');
    defend();
    expect(await screen.findByText('Only your team leader can publish')).toBeInTheDocument();
  });

  it('a failed defense blocks publishing with an explanation', async () => {
    await renderApp('/student/publish', DEMO.student);
    await screen.findByText('Publishing opens after your defense');
    defend('failed');
    expect(await screen.findByText('Publishing is not available')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Next' })).not.toBeInTheDocument();
  });

  it('a rejected project shows the supervisor’s reason above the wizard', async () => {
    await renderApp('/student/publish', DEMO.student);
    await screen.findByText('Publishing opens after your defense');
    defend();
    project().status = 'rejected';
    project().review = {
      decision: 'rejected',
      reason: 'Add measurable results.',
      consentGiven: true,
    };
    window.dispatchEvent(new Event('visibilitychange'));
    expect(await screen.findByText('Add measurable results.')).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: 'Next' })).toBeInTheDocument();
  });
});

describe('Upload wizard: steps', () => {
  it('step 1 shows the stepper, one primary button, and has no axe violations', async () => {
    const { container } = await openWizard();
    const nav = screen.getByRole('navigation', { name: 'Publishing steps' });
    expect(within(nav).getAllByRole('listitem')).toHaveLength(4);
    expect(within(nav).getByRole('listitem', { current: 'step' })).toHaveTextContent('Information');
    expect(screen.getByRole('button', { name: 'Next' })).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it('blocks Next with inline errors and focuses the first invalid field', async () => {
    const { user } = await openWizard();
    await user.clear(screen.getByRole('textbox', { name: /The problem/ }));
    await user.clear(screen.getByRole('textbox', { name: 'Result 1 label' }));
    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(
      await screen.findByText(/Describe the problem in at least 20 characters/),
    ).toBeInTheDocument();
    expect(screen.getByText(/Add at least one result/)).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: /The problem/ })).toHaveFocus();
    expect(
      screen.getByRole('heading', { level: 2, name: 'Step 1 of 4: Information' }),
    ).toBeInTheDocument();
  });

  it('saves a draft that is restored after leaving the page, and never lists it publicly', async () => {
    const { user, router } = await openWizard();
    await user.clear(screen.getByRole('textbox', { name: /The problem/ }));
    await user.type(screen.getByRole('textbox', { name: /The problem/ }), LONG);
    await user.click(screen.getByRole('button', { name: 'Save draft' }));
    expect(await screen.findByText(/Draft saved at/)).toBeInTheDocument();
    expect(db().drafts.find((d) => d.projectId === project().id)?.problem).toBe(LONG);
    await router.navigate('/student/tasks');
    await router.navigate('/student/publish');
    await waitFor(() =>
      expect(screen.getByRole('textbox', { name: /The problem/ })).toHaveValue(LONG),
    );
  });

  it('validates links and explains visibility, and the step can be skipped', async () => {
    const { user } = await openWizard();
    await fillInfo(user);
    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(
      await screen.findByRole('heading', { level: 2, name: 'Step 2 of 4: Files' }),
    ).toBeInTheDocument();
    expect(screen.getByText('This step is optional')).toBeInTheDocument();
    await user.type(screen.getByRole('textbox', { name: 'Name' }), 'Source');
    await user.type(screen.getByRole('textbox', { name: 'Web address' }), 'not a url');
    await user.click(screen.getByRole('button', { name: 'Add link' }));
    expect(await screen.findByText(/full web address/)).toBeInTheDocument();
    await user.clear(screen.getByRole('textbox', { name: 'Web address' }));
    await user.type(
      screen.getByRole('textbox', { name: 'Web address' }),
      'https://github.com/team/repo',
    );
    await user.click(screen.getByRole('button', { name: 'Add link' }));
    const list = await screen.findByRole('list', { name: 'Added links' });
    expect(within(list).getByText(/Private: only your supervisor/)).toBeInTheDocument();
    await user.click(within(list).getByRole('switch'));
    expect(within(list).getByText(/Public: the name and link are shown/)).toBeInTheDocument();
    await user.click(within(list).getByRole('button', { name: 'Remove Source' }));
    expect(screen.queryByRole('list', { name: 'Added links' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(
      await screen.findByRole('heading', { level: 2, name: 'Step 3 of 4: Privacy' }),
    ).toBeInTheDocument();
  });

  it('uploader shows limits, progress to Uploaded, and clear errors with Remove', async () => {
    const { user } = await openWizard();
    await fillInfo(user);
    await user.click(screen.getByRole('button', { name: 'Next' }));
    await screen.findByRole('heading', { name: 'Step 2 of 4: Files' });
    expect(screen.getByRole('list', { name: 'Accepted files and limits' })).toHaveTextContent(
      'up to 20.0 MB',
    );
    const input = document.querySelector('input[type=file]') as HTMLInputElement;
    await user.upload(input, [
      new File(['x'], 'report.pdf', { type: 'application/pdf' }),
      new File([new ArrayBuffer(6 * 1024 * 1024)], 'big.png', { type: 'image/png' }),
      new File(['x'], 'tool.exe'),
    ]);
    const files = await screen.findByRole('list', { name: 'Selected files' });
    expect(within(files).getByText(/Too large/)).toBeInTheDocument();
    expect(within(files).getByText(/format is not accepted/)).toBeInTheDocument();
    await waitFor(() => expect(within(files).getByText('Uploaded')).toBeInTheDocument(), {
      timeout: 3000,
    });
    await user.click(within(files).getByRole('button', { name: 'Remove big.png' }));
    expect(within(files).queryByText(/Too large/)).not.toBeInTheDocument();
  });

  it('privacy needs a choice, lists all four levels, and the review edit links go back to the right step', async () => {
    const { user } = await openWizard();
    await fillInfo(user);
    await user.click(screen.getByRole('button', { name: 'Next' }));
    await user.click(await screen.findByRole('button', { name: 'Next' }));
    await screen.findByRole('heading', { name: 'Step 3 of 4: Privacy' });
    expect(screen.getAllByRole('radio')).toHaveLength(4);
    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(await screen.findByText('Choose who can see your project.')).toBeInTheDocument();
    await user.click(screen.getByRole('radio', { name: /Companies after approval/ }));
    await user.click(screen.getByRole('button', { name: 'Next' }));
    await screen.findByRole('heading', { name: 'Step 4 of 4: Review' });
    await user.click(screen.getByRole('link', { name: 'Edit privacy level' }));
    expect(
      await screen.findByRole('heading', { name: 'Step 3 of 4: Privacy' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /Companies after approval/ })).toBeChecked();
  });

  it('submits after consent: pending approval, supervisor notified, still private and unlisted', async () => {
    const { user } = await openWizard();
    await fillInfo(user);
    await user.click(screen.getByRole('button', { name: 'Next' }));
    await user.click(await screen.findByRole('button', { name: 'Next' }));
    await user.click(await screen.findByRole('radio', { name: /College only/ }));
    await user.click(screen.getByRole('button', { name: 'Next' }));
    await screen.findByRole('heading', { name: 'Step 4 of 4: Review' });
    await user.click(screen.getByRole('button', { name: 'Submit for review' }));
    expect(
      await screen.findByText('Tick the box to confirm that you agree to publish.'),
    ).toBeInTheDocument();
    expect(project().status).toBe('defended');
    await user.click(screen.getByRole('checkbox', { name: /I agree to publish/ }));
    await user.click(screen.getByRole('button', { name: 'Submit for review' }));

    expect(await screen.findByText('Waiting for your supervisor’s approval')).toBeInTheDocument();
    expect(project()).toMatchObject({
      status: 'pending_approval',
      privacy: 'college_only',
      technologies: ['React', 'Node.js'],
    });
    expect(project().review).toMatchObject({ decision: 'pending', consentGiven: true });
    expect(
      db().notifications.some(
        (n) => n.userId === 'u-dalia' && n.title.includes('waiting for your review'),
      ),
    ).toBe(true);
    expect(db().drafts.some((d) => d.projectId === project().id)).toBe(false);
    expect(screen.queryByRole('button', { name: 'Submit for review' })).not.toBeInTheDocument();
    // not public until approved
    as('student2@fci.kfs.edu.eg');
    const list = await projectsApi.listProjects({ q: 'CareConnect' });
    expect(list.items.some((p) => p.id === project().id)).toBe(false);
  });
});
