import userEvent from '@testing-library/user-event';
import { screen, waitFor, within } from '@testing-library/react';
import { configureAxe } from 'vitest-axe';
import { db } from '@/services/mock/db';
import { DEMO, renderApp } from '@/test/renderApp';

const axe = configureAxe({ rules: { region: { enabled: false } } });
const prefsOf = (id: string) => db().preferences[id];

describe('Profile & settings', () => {
  it('shows profile, language, display and notification sections with no violations', async () => {
    const { container } = await renderApp('/settings', DEMO.student);
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Profile & settings' }),
    ).toBeInTheDocument();
    for (const h of ['Profile', 'Language', 'Display', 'Notifications'])
      expect(await screen.findByRole('heading', { level: 2, name: h })).toBeInTheDocument();
    expect(screen.getByLabelText(/^Full name/)).toHaveValue('Nour Hassan');
    const email = screen.getByLabelText('Email');
    expect(email).toHaveValue('student@fci.kfs.edu.eg');
    expect(email).toBeDisabled();
    expect(screen.getByText('Student')).toBeInTheDocument();
    expect(screen.getByRole('option', { name: /العربية/ })).toBeDisabled();
    expect(await axe(container)).toHaveNoViolations();
  });

  it('validates the name inline and focuses it', async () => {
    const user = userEvent.setup();
    await renderApp('/settings', DEMO.student);
    const name = await screen.findByLabelText(/^Full name/);
    await user.clear(name);
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(await screen.findByText('Enter your full name.')).toBeInTheDocument();
    expect(name).toHaveFocus();
  });

  it('saves the profile and notification choices, and the top bar shows the new name', async () => {
    const user = userEvent.setup();
    await renderApp('/settings', DEMO.student);
    const name = await screen.findByLabelText(/^Full name/);
    await user.clear(name);
    await user.type(name, 'Nour H. Hassan');
    await user.selectOptions(screen.getByLabelText('Department'), 'Computer Science');
    await user.click(screen.getByRole('switch', { name: 'Weekly digest' }));
    await user.click(screen.getByRole('switch', { name: 'Email notifications' }));
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(await screen.findByText('Settings saved')).toBeInTheDocument();
    expect(
      await screen.findByRole('button', { name: 'Account menu for Nour H. Hassan' }),
    ).toBeInTheDocument();
    expect(db().users.find((u) => u.id === 'u-nour')?.name).toBe('Nour H. Hassan');
    expect(prefsOf('u-nour')).toMatchObject({ notifyDigest: true, notifyEmail: false });
  });

  it('display choices apply immediately, persist on this device and are saved to the account', async () => {
    const user = userEvent.setup();
    await renderApp('/settings', DEMO.student);
    await screen.findByLabelText(/^Full name/);
    const display = within(
      screen.getByRole('heading', { level: 2, name: 'Display' }).closest('section') as HTMLElement,
    );
    await user.click(display.getByLabelText('Larger'));
    expect(document.documentElement).toHaveAttribute('data-text', 'large');
    await user.click(display.getByRole('switch', { name: 'High contrast' }));
    expect(document.documentElement).toHaveAttribute('data-contrast', 'high');
    expect(JSON.parse(localStorage.getItem('gradbridge.prefs')!)).toEqual({
      textSize: 'large',
      highContrast: true,
    });
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    await screen.findByText('Settings saved');
    expect(prefsOf('u-nour')).toMatchObject({ textSize: 'large', highContrast: true });
    document.documentElement.removeAttribute('data-text');
    document.documentElement.removeAttribute('data-contrast');
  });

  it('a company sees its company name and no department', async () => {
    await renderApp('/settings', DEMO.company);
    expect(await screen.findByText('Nile Health Labs')).toBeInTheDocument();
    expect(screen.queryByLabelText('Department')).not.toBeInTheDocument();
    expect(
      screen.getByText('Company', { selector: 'p:not([class*=fixedLabel])' }),
    ).toBeInTheDocument();
  });

  it('#profile scrolls to and focuses the profile card', async () => {
    await renderApp('/settings#profile', DEMO.student);
    await screen.findByLabelText(/^Full name/);
    await waitFor(() => expect(document.getElementById('profile')).toHaveFocus());
  });

  it('sidebar: Profile and Settings are told apart by the hash', async () => {
    await renderApp('/settings#profile', DEMO.student);
    await screen.findByLabelText(/^Full name/);
    const account = within(screen.getByRole('navigation', { name: 'Account' }));
    expect(account.getByRole('link', { name: 'Profile' })).toHaveAttribute('aria-current', 'page');
    expect(account.getByRole('link', { name: 'Settings' })).not.toHaveAttribute('aria-current');
  });

  it('visitors are sent to log in', async () => {
    const { router } = await renderApp('/settings');
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
  });
});
