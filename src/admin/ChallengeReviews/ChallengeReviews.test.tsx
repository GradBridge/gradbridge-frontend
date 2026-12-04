import userEvent from '@testing-library/user-event';
import { act, screen, waitFor, within } from '@testing-library/react';
import { configureAxe } from 'vitest-axe';
import { DEMO, renderApp, setViewport } from '@/test/renderApp';
import { db } from '@/services/mock/db';
import { as, ACCOUNTS } from '@/services/mock/testing';
import { challengesApi } from '@/services/api';

const axe = configureAxe({ rules: { region: { enabled: false } } });
const list = () => screen.findByRole('list', { name: 'Challenges' });
const pending = () => db().challenges.find((c) => c.status === 'pending_review')!;
const staffOf = (companyId: string) =>
  db()
    .companyUsers.filter((u) => u.companyId === companyId)
    .map((u) => u.id);

async function openPending(user: ReturnType<typeof userEvent.setup>) {
  const c = pending();
  await user.click(
    within(await list()).getByRole('button', {
      name: new RegExp(c.title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')),
    }),
  );
  await screen.findByRole('heading', { level: 2, name: c.title });
  return c;
}

beforeEach(() => setViewport(1280));

describe('Admin · Requests · Challenges', () => {
  it('lists every challenge, waiting ones first, and passes axe', async () => {
    const { container } = await renderApp('/admin/requests?tab=challenges', DEMO.admin);
    const items = within(await list()).getAllByRole('button');
    expect(items).toHaveLength(db().challenges.length);
    expect(items[0]).toHaveTextContent(pending().title);
    expect(items[0]).toHaveTextContent('Pending review');
    expect(await axe(container)).toHaveNoViolations();
  });

  it('shows the checklist and keeps Approve off until both points are ticked', async () => {
    const user = userEvent.setup();
    const { baseElement } = await renderApp('/admin/requests?tab=challenges', DEMO.admin);
    const c = await openPending(user);
    const panel = within(screen.getByRole('region', { name: c.title }));
    expect(panel.getByText(c.description)).toBeInTheDocument();
    const boxes = panel.getAllByRole('checkbox');
    expect(boxes.map((b) => (b as HTMLInputElement).labels?.[0].textContent)).toEqual([
      'It describes a genuine problem that students can work on.',
      'It is not a hiring advertisement.',
    ]);
    const approve = panel.getByRole('button', { name: 'Approve challenge' });
    expect(approve).toBeDisabled();
    await user.click(boxes[0]);
    expect(approve).toBeDisabled();
    await user.click(boxes[1]);
    expect(approve).toBeEnabled();
    expect(await axe(baseElement)).toHaveNoViolations();
  });

  it('approving publishes the challenge, notifies the company and shows it on the public page', async () => {
    const user = userEvent.setup();
    await renderApp('/admin/requests?tab=challenges', DEMO.admin);
    const c = await openPending(user);
    const panel = within(screen.getByRole('region', { name: c.title }));
    for (const b of panel.getAllByRole('checkbox')) await user.click(b);
    await user.click(panel.getByRole('button', { name: 'Approve challenge' }));
    expect(
      await screen.findByText('Challenge published. The company was notified.'),
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Approve challenge' })).toBeNull(),
    );

    expect(db().challenges.find((x) => x.id === c.id)!.status).toBe('published');
    expect(
      db().notifications.some(
        (n) => staffOf(c.companyId).includes(n.userId) && n.title === 'Your challenge is published',
      ),
    ).toBe(true);
    as(null);
    expect((await challengesApi.listPublicChallenges()).some((x) => x.id === c.id)).toBe(true);
    as(ACCOUNTS.admin);
  });

  it('rejecting needs a reason that reaches the company', async () => {
    const user = userEvent.setup();
    await renderApp('/admin/requests?tab=challenges', DEMO.admin);
    const c = await openPending(user);
    await user.click(screen.getByRole('button', { name: 'Reject challenge' }));
    const dialog = await screen.findByRole('dialog', { name: `Reject “${c.title}”?` });
    const confirm = within(dialog).getByRole('button', { name: 'Reject challenge' });
    expect(confirm).toBeDisabled();
    await user.type(
      within(dialog).getByLabelText(/Reason for the company/),
      'This reads as a job advert.',
    );
    await user.click(confirm);

    expect(
      await screen.findByText('Challenge rejected. The company was notified.'),
    ).toBeInTheDocument();
    expect(db().challenges.find((x) => x.id === c.id)!.status).toBe('rejected');
    expect(
      db().notifications.some(
        (n) => staffOf(c.companyId).includes(n.userId) && n.body === 'This reads as a job advert.',
      ),
    ).toBe(true);
    // not public
    as(null);
    expect((await challengesApi.listPublicChallenges()).some((x) => x.id === c.id)).toBe(false);
    as(ACCOUNTS.admin);
  });

  it('a reviewed challenge is read-only', async () => {
    const user = userEvent.setup();
    await renderApp('/admin/requests?tab=challenges', DEMO.admin);
    const done = db().challenges.find((c) => c.status === 'published')!;
    await user.click(
      within(await list()).getByRole('button', {
        name: new RegExp(done.title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')),
      }),
    );
    expect(await screen.findByText(/Students can see this challenge/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Approve challenge' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Reject challenge' })).toBeNull();
  });

  it('has an empty state when there are no challenges', async () => {
    const { router, baseElement } = await renderApp('/admin/dashboard', DEMO.admin);
    await screen.findByRole('heading', { level: 1, name: 'College dashboard' });
    db().challenges.splice(0);
    await act(() => router.navigate('/admin/requests?tab=challenges'));
    expect(
      await screen.findByRole('heading', { name: 'No challenges to review' }),
    ).toBeInTheDocument();
    expect(await axe(baseElement)).toHaveNoViolations();
  });
});
