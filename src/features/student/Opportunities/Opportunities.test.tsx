import userEvent from '@testing-library/user-event';
import { screen, waitFor, within } from '@testing-library/react';
import { configureAxe } from 'vitest-axe';
import { DEMO, renderApp, setViewport } from '@/test/renderApp';
import { db } from '@/services/mock/db';

const axe = configureAxe({ rules: { region: { enabled: false } } });
const refetch = () => window.dispatchEvent(new Event('visibilitychange'));
const project = () => db().projects.find((p) => p.teamId === 'team-04')!;
const challenge = (title: string) => db().challenges.find((c) => c.title === title)!;
const OPEN = 'Reduce missed clinic appointments';
beforeEach(() => setViewport(1280));

function addRequest() {
  project().status = 'published';
  db().contactRequests.push({
    id: 'cr-test',
    companyId: db().companies.find((c) => c.status === 'verified')!.id,
    projectId: project().id,
    message: 'We would like to discuss a pilot with your team.',
    status: 'pending',
    createdAt: new Date().toISOString(),
  });
  refetch();
}
async function openRequest(email: string = DEMO.student) {
  const user = userEvent.setup();
  const view = await renderApp('/student/opportunities/interest', email);
  await screen.findByText('No company has shown interest yet');
  addRequest();
  const list = await screen.findByRole('list', { name: 'Interest requests' });
  await user.click(within(list).getAllByRole('button')[0]);
  return { user, list, ...view };
}

describe('Interest requests', () => {
  it('shows an empty state with no pressure when nobody has shown interest', async () => {
    await renderApp('/student/opportunities/interest', DEMO.student);
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Company interest' }),
    ).toBeInTheDocument();
    expect(await screen.findByText('No company has shown interest yet')).toBeInTheDocument();
  });

  it('lists requests with text status and shows company, project and message with one primary action', async () => {
    const { list, container } = await openRequest();
    expect(within(list).getByText('Needs your answer')).toBeInTheDocument();
    expect(
      await screen.findByRole('heading', { level: 2, name: /NileHealth|Nile/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByText('We would like to discuss a pilot with your team.'),
    ).toBeInTheDocument();
    expect(screen.getAllByText(/CareConnect AI/).length).toBeGreaterThan(0);
    expect(await screen.findByRole('button', { name: 'Accept contact' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Decline' })).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it('Accept contact records the answer and forwards it to the college', async () => {
    const { user } = await openRequest();
    await user.click(await screen.findByRole('button', { name: 'Accept contact' }));
    expect(await screen.findByText(/Your answer was sent to the college/)).toBeInTheDocument();
    expect(db().contactRequests.find((r) => r.id === 'cr-test')?.status).toBe('student_accepted');
    expect(db().notifications.some((n) => n.title === 'A team accepted a company request')).toBe(
      true,
    );
    expect(screen.queryByRole('button', { name: 'Accept contact' })).not.toBeInTheDocument();
  });

  it('Decline asks for confirmation first and records the answer', async () => {
    const { user } = await openRequest();
    await user.click(await screen.findByRole('button', { name: 'Decline' }));
    const dialog = await screen.findByRole('dialog', { name: /Decline the request from/ });
    expect(within(dialog).getByRole('button', { name: 'Cancel' })).toHaveFocus();
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(db().contactRequests.find((r) => r.id === 'cr-test')?.status).toBe('pending');
    await user.click(screen.getByRole('button', { name: 'Decline' }));
    await user.click(
      within(await screen.findByRole('dialog')).getByRole('button', { name: 'Decline request' }),
    );
    expect(await screen.findByText(/You declined/)).toBeInTheDocument();
    expect(db().contactRequests.find((r) => r.id === 'cr-test')?.status).toBe('student_declined');
  });

  it('members can read a request but only the leader can answer', async () => {
    await openRequest('omar.salah@fci.kfs.edu.eg');
    expect(await screen.findByText('Only your team leader can answer')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Accept contact' })).not.toBeInTheDocument();
  });
});

describe('Open challenges', () => {
  it('lists only open challenges and shows the description with a deadline', async () => {
    const user = userEvent.setup();
    const { container } = await renderApp('/student/opportunities/challenges', DEMO.student);
    const list = await screen.findByRole('list', { name: 'Open challenges' });
    expect(within(list).getByText(OPEN)).toBeInTheDocument();
    expect(
      within(list).queryByText('Summarise patient feedback in Arabic'),
    ).not.toBeInTheDocument();
    expect(
      within(list).queryByText('Low-cost soil moisture alerts for smallholders'),
    ).not.toBeInTheDocument();
    await user.click(within(list).getByRole('button', { name: new RegExp(OPEN) }));
    expect(await screen.findByRole('heading', { level: 2, name: OPEN })).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: 'Send proposal' })).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it('validates the proposal, sends it, links a project, and then shows a confirmation instead of the form', async () => {
    const user = userEvent.setup();
    await renderApp('/student/opportunities/challenges', DEMO.student);
    await user.click(await screen.findByRole('button', { name: new RegExp(OPEN) }));
    await user.click(await screen.findByRole('button', { name: 'Send proposal' }));
    expect(
      await screen.findByText('Describe your idea in at least 20 characters.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: /Your proposal/ })).toHaveFocus();

    await user.type(
      screen.getByRole('textbox', { name: /Your proposal/ }),
      'We will build SMS reminders with a clinic dashboard.',
    );
    await user.selectOptions(
      screen.getByRole('combobox', { name: /Link one of your projects/ }),
      project().id,
    );
    await user.click(screen.getByRole('button', { name: 'Send proposal' }));

    expect(await screen.findByText('Proposal sent')).toBeInTheDocument();
    expect(await screen.findByText('What you sent')).toBeInTheDocument();
    const saved = db().proposals.find(
      (p) => p.challengeId === challenge(OPEN).id && p.teamId === 'team-04',
    )!;
    expect(saved).toMatchObject({ teamId: 'team-04', projectId: project().id });
    expect(screen.queryByRole('button', { name: 'Send proposal' })).not.toBeInTheDocument();
  });

  it('after the deadline the form is replaced by a Closed notice', async () => {
    const user = userEvent.setup();
    await renderApp('/student/opportunities/challenges', DEMO.student);
    await user.click(await screen.findByRole('button', { name: new RegExp(OPEN) }));
    await screen.findByRole('button', { name: 'Send proposal' });
    challenge(OPEN).deadline = new Date(Date.now() - 60_000).toISOString();
    refetch();
    expect(await screen.findByText('Closed')).toBeInTheDocument();
    expect(
      screen.getByText('This challenge is no longer accepting proposals.'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Send proposal' })).not.toBeInTheDocument();
  });

  it('flips to Closed the moment the deadline arrives while the form is open', async () => {
    const user = userEvent.setup();
    await renderApp('/student/opportunities/challenges', DEMO.student);
    await user.click(await screen.findByRole('button', { name: new RegExp(OPEN) }));
    await screen.findByRole('button', { name: 'Send proposal' });
    challenge(OPEN).deadline = new Date(Date.now() + 500).toISOString();
    refetch();
    expect(await screen.findByText('Closed', {}, { timeout: 4000 })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Send proposal' })).not.toBeInTheDocument();
  });

  it('if the deadline passes while the form is open, sending shows Closed and keeps nothing', async () => {
    const user = userEvent.setup();
    await renderApp('/student/opportunities/challenges', DEMO.student);
    await user.click(await screen.findByRole('button', { name: new RegExp(OPEN) }));
    await user.type(
      await screen.findByRole('textbox', { name: /Your proposal/ }),
      'We will build SMS reminders with a clinic dashboard.',
    );
    challenge(OPEN).deadline = new Date(Date.now() - 60_000).toISOString();
    await user.click(screen.getByRole('button', { name: 'Send proposal' }));
    expect(await screen.findByText('Closed')).toBeInTheDocument();
    expect(
      db().proposals.some((p) => p.challengeId === challenge(OPEN).id && p.teamId === 'team-04'),
    ).toBe(false);
  });

  it('members and students without a team cannot send a proposal', async () => {
    const user = userEvent.setup();
    await renderApp('/student/opportunities/challenges', 'omar.salah@fci.kfs.edu.eg');
    await user.click(await screen.findByRole('button', { name: new RegExp(OPEN) }));
    expect(
      await screen.findByText('Only your team leader can send a proposal'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Send proposal' })).not.toBeInTheDocument();
  });

  it('a student without a team is told only teams can send proposals', async () => {
    const user = userEvent.setup();
    await renderApp('/student/opportunities/challenges', DEMO.student2);
    await user.click(await screen.findByRole('button', { name: new RegExp(OPEN) }));
    expect(await screen.findByText('Only teams can send proposals')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Send proposal' })).toBeNull());
  });

  it('on a phone the list and detail are one column with a Back button', async () => {
    setViewport(390);
    const user = userEvent.setup();
    await renderApp('/student/opportunities/challenges', DEMO.student);
    await user.click(await screen.findByRole('button', { name: new RegExp(OPEN) }));
    expect(await screen.findByRole('heading', { level: 2, name: OPEN })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Back to challenges' }));
    expect(await screen.findByRole('list', { name: 'Open challenges' })).toBeInTheDocument();
  });
});
