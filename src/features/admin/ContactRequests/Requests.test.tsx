import userEvent from '@testing-library/user-event';
import { act, screen, waitFor, within } from '@testing-library/react';
import { configureAxe } from 'vitest-axe';
import { DEMO, renderApp, setViewport } from '@/test/renderApp';
import { db } from '@/services/mock/db';
import { as, ACCOUNTS } from '@/services/mock/testing';
import { companiesApi } from '@/services/api';

const axe = configureAxe({ rules: { region: { enabled: false } } });
const list = () => screen.findByRole('list', { name: 'Contact requests' });
const rowFor = async (company: string, project: string) =>
  within(await list()).getByRole('button', {
    name: new RegExp(`${company}.*${project.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`),
  });

const accepted = () => db().contactRequests.find((r) => r.status === 'student_accepted')!;
const names = (id: string) => {
  const r = db().contactRequests.find((x) => x.id === id)!;
  return {
    r,
    company: db().companies.find((c) => c.id === r.companyId)!,
    project: db().projects.find((p) => p.id === r.projectId)!,
  };
};

beforeEach(() => setViewport(1280));

describe('Admin · Requests · Contact requests', () => {
  it('is one page with two tabs and lists every request, waiting ones first', async () => {
    const { container } = await renderApp('/admin/requests', DEMO.admin);
    expect(await screen.findByRole('heading', { level: 1, name: 'Requests' })).toBeInTheDocument();
    const tabs = screen.getAllByRole('tab').map((t) => t.textContent);
    expect(tabs).toEqual(['Contact requests', 'Challenges']);
    const items = within(await list()).getAllByRole('button');
    expect(items).toHaveLength(db().contactRequests.length);
    const { company } = names(accepted().id);
    expect(items[0]).toHaveTextContent(company.name);
    expect(items[0]).toHaveTextContent('Team accepted');
    expect(await axe(container)).toHaveNoViolations();
  });

  it('the decision panel shows company, project, message and the student’s response', async () => {
    const user = userEvent.setup();
    const { baseElement } = await renderApp('/admin/requests', DEMO.admin);
    const { r, company, project } = names(accepted().id);
    await user.click(await rowFor(company.name, project.name));
    const panel = within(await screen.findByRole('region', { name: new RegExp(project.name) }));
    expect(panel.getByText(r.message)).toBeInTheDocument();
    expect(panel.getByText(/The team leader accepted/)).toBeInTheDocument();
    expect(panel.getByText(/never see their contact details/)).toBeInTheDocument();
    expect(panel.getByRole('button', { name: 'Approve request' })).toBeInTheDocument();
    expect(panel.getByRole('button', { name: 'Decline request' })).toBeInTheDocument();
    expect(main().queryByText(/@/)).toBeNull();
    expect(await axe(baseElement)).toHaveNoViolations();
  });

  it('a request the team has not accepted cannot be decided yet', async () => {
    const user = userEvent.setup();
    await renderApp('/admin/requests', DEMO.admin);
    const { company, project } = names(
      db().contactRequests.find((r) => r.status === 'pending')!.id,
    );
    await user.click(await rowFor(company.name, project.name));
    expect(await screen.findByText(/has not answered yet/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Approve request' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Decline request' })).toBeNull();
  });

  it('approving notifies the company and updates the company’s own requests page', async () => {
    const user = userEvent.setup();
    await renderApp('/admin/requests', DEMO.admin);
    const { r, company, project } = names(accepted().id);
    await user.click(await rowFor(company.name, project.name));
    await user.click(await screen.findByRole('button', { name: 'Approve request' }));
    expect(
      await screen.findByText('Request approved. The company was notified.'),
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Approve request' })).toBeNull(),
    );
    expect(screen.getByText(/You approved this request/)).toBeInTheDocument();

    expect(db().contactRequests.find((x) => x.id === r.id)!.status).toBe('approved');
    const staff = db()
      .companyUsers.filter((u) => u.companyId === company.id)
      .map((u) => u.id);
    expect(
      db().notifications.some(
        (n) => staff.includes(n.userId) && n.title === 'The college approved your request',
      ),
    ).toBe(true);
    expect(db().audit[0]).toMatchObject({ action: 'Approved contact request' });

    const companyEmail = db().users.find((u) => u.id === staff[0])!.email;
    as(companyEmail);
    const mine = await companiesApi.listContactRequests();
    expect(mine.find((x) => x.id === r.id)!.status).toBe('approved');
    as(ACCOUNTS.admin);
  });

  it('declining sends a polite message and asks for no reason', async () => {
    const user = userEvent.setup();
    await renderApp('/admin/requests', DEMO.admin);
    const { r, company, project } = names(accepted().id);
    await user.click(await rowFor(company.name, project.name));
    await user.click(await screen.findByRole('button', { name: 'Decline request' }));
    const dialog = await screen.findByRole('dialog', {
      name: `Decline ${company.name}’s request?`,
    });
    expect(within(dialog).queryByRole('textbox')).toBeNull();
    expect(within(dialog).getByText(/No reason is sent/)).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Decline request' }));

    expect(
      await screen.findByText('Request declined. The company was notified politely.'),
    ).toBeInTheDocument();
    expect(db().contactRequests.find((x) => x.id === r.id)!.status).toBe('declined');
    const staff = db()
      .companyUsers.filter((u) => u.companyId === company.id)
      .map((u) => u.id);
    expect(
      db().notifications.some(
        (n) => staff.includes(n.userId) && n.title === 'Your request was declined',
      ),
    ).toBe(true);
  });

  it('the Challenges tab lives in the URL', async () => {
    const user = userEvent.setup();
    const { router } = await renderApp('/admin/requests', DEMO.admin);
    await list();
    await user.click(screen.getByRole('tab', { name: 'Challenges' }));
    await waitFor(() => expect(router.state.location.search).toBe('?tab=challenges'));
    expect(await screen.findByRole('list', { name: 'Challenges' })).toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: 'Contact requests' }));
    await waitFor(() => expect(router.state.location.search).toBe(''));
  });

  it('on a phone the list and the decision take turns, with a Back button', async () => {
    setViewport(390);
    const user = userEvent.setup();
    await renderApp('/admin/requests', DEMO.admin);
    const { company, project } = names(accepted().id);
    await user.click(await rowFor(company.name, project.name));
    expect(screen.queryByRole('list', { name: 'Contact requests' })).toBeNull();
    await user.click(await screen.findByRole('button', { name: 'Back to requests' }));
    expect(await list()).toBeInTheDocument();
  });

  it('has an empty state when there are no requests', async () => {
    const { router, baseElement } = await renderApp('/admin/dashboard', DEMO.admin);
    await screen.findByRole('heading', { level: 1, name: 'College dashboard' });
    db().contactRequests.splice(0);
    await act(() => router.navigate('/admin/requests'));
    expect(await screen.findByRole('heading', { name: 'No contact requests' })).toBeInTheDocument();
    expect(await axe(baseElement)).toHaveNoViolations();
  });

  it('is closed to other roles', async () => {
    await renderApp('/admin/requests', DEMO.student);
    expect(
      await screen.findByRole('heading', { level: 1, name: /do not have access/i }),
    ).toBeInTheDocument();
  });
});

function main() {
  return within(screen.getByRole('main'));
}
