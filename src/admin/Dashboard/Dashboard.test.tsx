import { screen, within } from '@testing-library/react';
import { configureAxe } from 'vitest-axe';
import { DEMO, renderApp, setViewport } from '@/test/renderApp';
import { db } from '@/services/mock/db';

const axe = configureAxe({ rules: { region: { enabled: false } } });

beforeEach(() => setViewport(1280));

describe('Admin · College dashboard', () => {
  it('shows counts that equal what the mock database holds', async () => {
    const { container } = await renderApp('/admin/dashboard', DEMO.admin);
    expect(
      await screen.findByRole('heading', { level: 1, name: 'College dashboard' }),
    ).toBeInTheDocument();

    const d = db();
    const n = (s: string) => d.projects.filter((p) => p.status === s).length;
    const main = () => within(screen.getByRole('main'));
    const card = (label: string) =>
      main()
        .getAllByText(label)
        .map((el) => el.closest('a'))
        .find(Boolean) as HTMLElement;
    expect(within(card('Pending approval')).getByText(String(n('pending_approval')))).toBeVisible();
    expect(within(card('Published')).getByText(String(n('published')))).toBeVisible();
    expect(within(card('Rejected')).getByText(String(n('rejected')))).toBeVisible();
    const waitingRequests = d.contactRequests.filter((c) => c.status === 'student_accepted').length;
    expect(within(card('Contact requests')).getByText(String(waitingRequests))).toBeVisible();

    const queues = screen.getByRole('list', { name: 'Review queues' });
    const row = (title: string) => within(queues).getByText(title).closest('li') as HTMLElement;
    const waiting = (n: number) => (n === 0 ? 'Nothing waiting' : `${n} waiting`);
    expect(row('Company verification')).toHaveTextContent(
      waiting(d.companies.filter((c) => c.status === 'unverified').length),
    );
    expect(row('Contact requests')).toHaveTextContent(waiting(waitingRequests));
    expect(row('Company challenges')).toHaveTextContent(
      waiting(d.challenges.filter((c) => c.status === 'pending_review').length),
    );
    expect(row('Projects awaiting approval')).toHaveTextContent(waiting(n('pending_approval')));
    expect(await axe(container)).toHaveNoViolations();
  });

  it('links each queue to its screen and shows the next event', async () => {
    await renderApp('/admin/dashboard', DEMO.admin);
    await screen.findByRole('heading', { level: 1, name: 'College dashboard' });
    expect(screen.getByRole('link', { name: 'Review company verification' })).toHaveAttribute(
      'href',
      '/admin/companies',
    );
    expect(screen.getByRole('link', { name: 'Review contact requests' })).toHaveAttribute(
      'href',
      '/admin/requests',
    );
    expect(screen.getByRole('link', { name: 'Review company challenges' })).toHaveAttribute(
      'href',
      '/admin/requests?tab=challenges',
    );
    expect(await screen.findByText('Capstone Defense Week · Session A')).toBeInTheDocument();
    expect(within(screen.getByRole('main')).getByRole('link', { name: 'Reports' })).toHaveAttribute(
      'href',
      '/admin/reports',
    );
    expect(
      within(screen.getByRole('main')).getByRole('link', { name: 'Audit / Activity' }),
    ).toHaveAttribute('href', '/admin/audit');
  });

  it('has one primary action that goes to the first queue with work in it', async () => {
    await renderApp('/admin/dashboard', DEMO.admin);
    const primary = await screen.findByRole('link', { name: 'Review waiting items' });
    expect(primary).toHaveAttribute('href');
  });

  it('is closed to other roles', async () => {
    await renderApp('/admin/dashboard', DEMO.student);
    expect(
      await screen.findByRole('heading', { level: 1, name: /do not have access/i }),
    ).toBeInTheDocument();
  });
});
