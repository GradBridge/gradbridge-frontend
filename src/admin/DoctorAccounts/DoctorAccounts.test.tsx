import userEvent from '@testing-library/user-event';
import { act, screen, waitFor, within } from '@testing-library/react';
import { configureAxe } from 'vitest-axe';
import { DEMO, renderApp, setViewport } from '@/test/renderApp';
import { db } from '@/services/mock/db';

const axe = configureAxe({ rules: { region: { enabled: false } } });

beforeEach(() => setViewport(1280));

async function openInvite(user: ReturnType<typeof userEvent.setup>) {
  await user.click(await screen.findByRole('button', { name: 'Invite doctor' }));
  return screen.findByRole('dialog', { name: 'Invite a doctor' });
}

describe('Admin · Doctor accounts', () => {
  it('lists every doctor with department and status, and passes axe', async () => {
    const { container } = await renderApp('/admin/doctors', DEMO.admin);
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Doctor accounts' }),
    ).toBeInTheDocument();
    const table = within(await screen.findByRole('table', { name: 'Doctors' }));
    const doctors = db().users.filter((u) => u.role === 'doctor');
    expect(table.getAllByRole('row').length - 1).toBe(doctors.length);
    for (const d of doctors)
      expect(table.getByRole('rowheader', { name: d.name })).toBeInTheDocument();
    const invited = doctors.filter((d) => d.status === 'invited').length;
    expect(screen.queryAllByText('Waiting for first sign-in')).toHaveLength(invited);
    expect(await axe(container)).toHaveNoViolations();
  });

  it('invalid and duplicate emails are explained next to the email field', async () => {
    const user = userEvent.setup();
    await renderApp('/admin/doctors', DEMO.admin);
    const sheet = await openInvite(user);
    const dialog = within(sheet);

    await user.click(dialog.getByRole('button', { name: 'Send invitation' }));
    expect(dialog.getByText('Enter the doctor’s full name.')).toBeInTheDocument();
    expect(dialog.getByText('Enter a full email address.')).toBeInTheDocument();
    expect(dialog.getByText('Choose a department.')).toBeInTheDocument();

    await user.type(dialog.getByLabelText(/Full name/), 'Dr. Hana Fouad');
    await user.type(dialog.getByLabelText(/Official email/), 'hana@gmail.com');
    await user.selectOptions(dialog.getByLabelText(/Department/), 'Computer Science');
    await user.click(dialog.getByRole('button', { name: 'Send invitation' }));
    const emailField = dialog.getByLabelText(/Official email/);
    await waitFor(() => expect(emailField).toBeInvalid());
    expect(dialog.getByText('Use a college email address.')).toBeInTheDocument();

    const existing = db().users.find((u) => u.role === 'doctor')!;
    await user.clear(emailField);
    await user.type(emailField, existing.email);
    await user.click(dialog.getByRole('button', { name: 'Send invitation' }));
    expect(
      await dialog.findByText('An account with this email already exists.'),
    ).toBeInTheDocument();
    // nothing was created
    expect(db().users.some((u) => u.name === 'Dr. Hana Fouad')).toBe(false);
  });

  it('inviting creates a pending doctor, an audit entry, and shows it in the table', async () => {
    const user = userEvent.setup();
    const { baseElement } = await renderApp('/admin/doctors', DEMO.admin);
    const sheet = await openInvite(user);
    expect(await axe(baseElement)).toHaveNoViolations();
    const dialog = within(sheet);
    expect(dialog.getByText(/role is set by the system/i)).toBeInTheDocument();
    await user.type(dialog.getByLabelText(/Full name/), 'Dr. Hana Fouad');
    await user.type(dialog.getByLabelText(/Official email/), 'hana.fouad@fci.kfs.edu.eg');
    await user.selectOptions(dialog.getByLabelText(/Department/), 'Computer Science');
    await user.click(dialog.getByRole('button', { name: 'Send invitation' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(await screen.findByText('Invitation sent to Dr. Hana Fouad.')).toBeInTheDocument();
    const row = (await screen.findByRole('rowheader', { name: 'Dr. Hana Fouad' })).closest('tr')!;
    expect(within(row).getByText('Invited')).toBeInTheDocument();
    expect(within(row).getByText('Waiting for first sign-in')).toBeInTheDocument();
    expect(screen.getByText(/invitation(s)? pending/)).toBeInTheDocument();

    const created = db().users.find((u) => u.email === 'hana.fouad@fci.kfs.edu.eg')!;
    expect(created.role).toBe('doctor');
    expect(created.status).toBe('invited');
    expect(db().audit[0]).toMatchObject({ action: 'Invited doctor', target: 'Dr. Hana Fouad' });
  });

  it('is closed to other roles', async () => {
    await renderApp('/admin/doctors', DEMO.student);
    expect(
      await screen.findByRole('heading', { level: 1, name: /do not have access/i }),
    ).toBeInTheDocument();
  });
});

describe('Admin · Audit / Activity', () => {
  it('lists who did what and when, newest first', async () => {
    const { container } = await renderApp('/admin/audit', DEMO.admin);
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Audit / Activity' }),
    ).toBeInTheDocument();
    const table = within(await screen.findByRole('table', { name: 'Activity log' }));
    const entries = [...db().audit].sort((a, b) => b.at.localeCompare(a.at));
    const rows = table.getAllByRole('row').slice(1);
    expect(rows).toHaveLength(Math.min(15, entries.length));
    expect(within(rows[0]).getByText(entries[0].actorName)).toBeInTheDocument();
    expect(within(rows[0]).getByText(entries[0].action)).toBeInTheDocument();
    expect(within(rows[0]).getByText(entries[0].target)).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it('shows an invitation made on the Doctors page', async () => {
    const user = userEvent.setup();
    const { router } = await renderApp('/admin/doctors', DEMO.admin);
    const dialog = within(await openInvite(user));
    await user.type(dialog.getByLabelText(/Full name/), 'Dr. Hana Fouad');
    await user.type(dialog.getByLabelText(/Official email/), 'hana.fouad@fci.kfs.edu.eg');
    await user.selectOptions(dialog.getByLabelText(/Department/), 'Information Systems');
    await user.click(dialog.getByRole('button', { name: 'Send invitation' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

    await act(() => router.navigate('/admin/audit'));
    const table = within(await screen.findByRole('table', { name: 'Activity log' }));
    const first = table.getAllByRole('row')[1];
    expect(within(first).getByText('Invited doctor')).toBeInTheDocument();
    expect(within(first).getByText('Dr. Hana Fouad')).toBeInTheDocument();
  });

  it('has an empty state', async () => {
    const { router, baseElement } = await renderApp('/admin/dashboard', DEMO.admin);
    await screen.findByRole('heading', { level: 1, name: 'College dashboard' });
    db().audit.splice(0);
    await act(() => router.navigate('/admin/audit'));
    expect(await screen.findByRole('heading', { name: 'No activity yet' })).toBeInTheDocument();
    expect(await axe(baseElement)).toHaveNoViolations();
  });
});
