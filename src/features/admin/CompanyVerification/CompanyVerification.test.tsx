import userEvent from '@testing-library/user-event';
import { screen, waitFor, within } from '@testing-library/react';
import { configureAxe } from 'vitest-axe';
import { DEMO, renderApp, setViewport } from '@/test/renderApp';
import { db } from '@/services/mock/db';
import { as, ACCOUNTS } from '@/services/mock/testing';
import { companiesApi } from '@/services/api';

const axe = configureAxe({ rules: { region: { enabled: false } } });
const table = () => screen.findByRole('table', { name: 'Companies' });

beforeEach(() => setViewport(1280));

describe('Admin · Company verification', () => {
  it('shows companies waiting for review by default, with domain and status', async () => {
    const { container } = await renderApp('/admin/companies', DEMO.admin);
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Company verification' }),
    ).toBeInTheDocument();
    const t = within(await table());
    const waiting = db().companies.filter((c) => c.status === 'unverified');
    expect(t.getAllByRole('row').length - 1).toBe(waiting.length);
    for (const c of waiting) {
      expect(t.getByRole('rowheader', { name: c.name })).toBeInTheDocument();
      expect(t.getByRole('button', { name: `Review ${c.name}` })).toBeInTheDocument();
    }
    expect(await axe(container)).toHaveNoViolations();
  });

  it('the filter reaches verified, rejected and all companies', async () => {
    const user = userEvent.setup();
    const { router } = await renderApp('/admin/companies', DEMO.admin);
    await table();
    await user.click(screen.getByLabelText('All'));
    await waitFor(() => expect(router.state.location.search).toBe('?status=all'));
    await waitFor(async () =>
      expect(within(await table()).getAllByRole('row').length - 1).toBe(db().companies.length),
    );
    await user.click(screen.getByLabelText('Rejected'));
    expect(
      await screen.findByRole('rowheader', { name: 'Giza Retail Systems' }),
    ).toBeInTheDocument();
  });

  it('the Review sheet shows the details and keeps Verify off until all four checks are ticked', async () => {
    const user = userEvent.setup();
    const { baseElement } = await renderApp('/admin/companies', DEMO.admin);
    await user.click(await screen.findByRole('button', { name: 'Review NewCo Analytics' }));
    const sheet = await screen.findByRole('dialog', { name: 'Review NewCo Analytics' });
    const co = db().companies.find((c) => c.name === 'NewCo Analytics')!;
    expect(within(sheet).getByText(co.registrationNumber)).toBeInTheDocument();
    expect(
      within(sheet).getByRole('link', {
        name: new RegExp(co.website.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')),
      }),
    ).toHaveAttribute('target', '_blank');
    const boxes = within(sheet).getAllByRole('checkbox');
    expect(boxes).toHaveLength(4);
    const verify = within(sheet).getByRole('button', { name: 'Verify company' });
    expect(verify).toBeDisabled();
    for (const b of boxes.slice(0, 3)) await user.click(b);
    expect(verify).toBeDisabled();
    await user.click(boxes[3]);
    expect(verify).toBeEnabled();
    expect(await axe(baseElement)).toHaveNoViolations();
  });

  it('verifying notifies the company and turns on its interest actions immediately', async () => {
    const user = userEvent.setup();
    await renderApp('/admin/companies', DEMO.admin);
    await user.click(await screen.findByRole('button', { name: 'Review NewCo Analytics' }));
    const sheet = await screen.findByRole('dialog');
    for (const b of within(sheet).getAllByRole('checkbox')) await user.click(b);
    await user.click(within(sheet).getByRole('button', { name: 'Verify company' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(await screen.findByText(/NewCo Analytics is verified/)).toBeInTheDocument();
    // the row left the "Waiting" list
    await waitFor(() =>
      expect(screen.queryByRole('rowheader', { name: 'NewCo Analytics' })).toBeNull(),
    );

    const co = db().companies.find((c) => c.name === 'NewCo Analytics')!;
    expect(co.status).toBe('verified');
    const staff = db()
      .companyUsers.filter((u) => u.companyId === co.id)
      .map((u) => u.id);
    expect(
      db().notifications.some(
        (n) => staff.includes(n.userId) && n.title === 'Your company is verified',
      ),
    ).toBe(true);
    expect(db().audit.some((a) => a.action === 'Verified company' && a.target === co.name)).toBe(
      true,
    );

    as(ACCOUNTS.newco);
    expect((await companiesApi.getVerification()).canShowInterest).toBe(true);
    as(ACCOUNTS.admin);
  });

  it('rejecting needs a reason, is confirmed with a specific button, and notifies the company', async () => {
    const user = userEvent.setup();
    await renderApp('/admin/companies', DEMO.admin);
    await user.click(await screen.findByRole('button', { name: 'Review Cairo Logistics Co.' }));
    const sheet = await screen.findByRole('dialog', { name: 'Review Cairo Logistics Co.' });
    await user.click(within(sheet).getByRole('button', { name: 'Reject company' }));
    const confirm = await screen.findByRole('dialog', { name: 'Reject Cairo Logistics Co.?' });
    const submit = within(confirm).getByRole('button', { name: 'Reject company' });
    expect(submit).toBeDisabled();
    await user.type(
      within(confirm).getByLabelText(/Reason for the company/),
      'Registration number not found.',
    );
    expect(submit).toBeEnabled();
    await user.click(submit);

    expect(await screen.findByText(/Cairo Logistics Co\. was rejected/)).toBeInTheDocument();
    const co = db().companies.find((c) => c.name === 'Cairo Logistics Co.')!;
    expect(co.status).toBe('rejected');
    const staff = db()
      .companyUsers.filter((u) => u.companyId === co.id)
      .map((u) => u.id);
    expect(
      db().notifications.some(
        (n) => staff.includes(n.userId) && n.body === 'Registration number not found.',
      ),
    ).toBe(true);
  });

  it('shows an empty state when nobody is waiting', async () => {
    const { baseElement } = await renderApp('/admin/companies', DEMO.admin);
    await table();
    db().companies.forEach((c) => {
      if (c.status === 'unverified') c.status = 'verified';
    });
    const user = userEvent.setup();
    await user.click(screen.getByLabelText('Rejected'));
    await user.click(screen.getByLabelText('Waiting'));
    expect(
      await screen.findByRole('heading', { name: 'No companies are waiting' }),
    ).toBeInTheDocument();
    expect(await axe(baseElement)).toHaveNoViolations();
  });

  it('is closed to other roles', async () => {
    await renderApp('/admin/companies', DEMO.company);
    expect(
      await screen.findByRole('heading', { level: 1, name: /do not have access/i }),
    ).toBeInTheDocument();
  });
});
