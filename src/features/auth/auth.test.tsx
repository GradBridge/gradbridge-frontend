import userEvent from '@testing-library/user-event';
import { act, screen, waitFor, within } from '@testing-library/react';
import { configureAxe } from 'vitest-axe';
import { DEMO, renderApp } from '@/test/renderApp';

const axe = configureAxe({ rules: { region: { enabled: false } } });

async function toOtp(email: string, path = '/login') {
  const user = userEvent.setup();
  const utils = await renderApp(path);
  await user.type(await screen.findByLabelText(/^Email/), email);
  await user.click(screen.getByRole('button', { name: 'Send code' }));
  await screen.findByRole('heading', { level: 1, name: 'Enter your code' });
  return { user, ...utils };
}
const codeInput = () => screen.getByLabelText(/6-digit code/);

describe('Login', () => {
  it('step 1: one h1, visible email label, demo accounts, no violations', async () => {
    const { container } = await renderApp('/login');
    expect(await screen.findByRole('heading', { level: 1, name: 'Log in' })).toBeInTheDocument();
    const email = screen.getByLabelText(/^Email/);
    expect(email).toHaveAttribute('type', 'email');
    expect(email).toHaveAttribute('autocomplete', 'email');
    expect(screen.getByText('Demo accounts')).toBeInTheDocument();
    expect(screen.getByText(/invited accounts only/i)).toBeInTheDocument();
    expect(screen.queryByRole('radio')).not.toBeInTheDocument(); // no role picker on login
    expect(await axe(container)).toHaveNoViolations();
  });

  it('a demo account button fills the email', async () => {
    const user = userEvent.setup();
    await renderApp('/login');
    await user.click(await screen.findByRole('button', { name: /Use Admin account/ }));
    expect(screen.getByLabelText(/^Email/)).toHaveValue('admin@fci.kfs.edu.eg');
  });

  it('shows an inline error and focuses the email field when it is empty or invalid', async () => {
    const user = userEvent.setup();
    await renderApp('/login');
    await user.click(await screen.findByRole('button', { name: 'Send code' }));
    expect(await screen.findByText('Enter your email address.')).toBeInTheDocument();
    expect(screen.getByLabelText(/^Email/)).toHaveFocus();
    expect(screen.getByLabelText(/^Email/)).toHaveAttribute('aria-invalid', 'true');
    await user.type(screen.getByLabelText(/^Email/), 'nope');
    await user.click(screen.getByRole('button', { name: 'Send code' }));
    expect(await screen.findByText(/Enter a valid email address/)).toBeInTheDocument();
  });

  it('an unknown email gets an error under the field and keeps what was typed', async () => {
    const user = userEvent.setup();
    await renderApp('/login');
    await user.type(await screen.findByLabelText(/^Email/), 'nobody@example.com');
    await user.click(screen.getByRole('button', { name: 'Send code' }));
    expect(await screen.findByText(/could not find an account/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^Email/)).toHaveValue('nobody@example.com');
  });

  it('step 2: numeric one-time-code input, expiry text, demo hint, no violations', async () => {
    await toOtp(DEMO.student);
    const input = codeInput();
    expect(input).toHaveAttribute('autocomplete', 'one-time-code');
    expect(input).toHaveAttribute('inputmode', 'numeric');
    expect(input).toHaveFocus();
    expect(screen.getByText(/expires in 10 minutes/)).toBeInTheDocument();
    expect(screen.getByText(DEMO.student)).toBeInTheDocument();
    expect(screen.getByText('123456')).toBeInTheDocument();
    expect(await axe(document.body)).toHaveNoViolations();
  });

  it('strips non-digits, supports paste and limits to 6 digits', async () => {
    const { user } = await toOtp(DEMO.student);
    await user.type(codeInput(), '12ab34');
    expect(codeInput()).toHaveValue('1234');
    await user.clear(codeInput());
    await user.click(codeInput());
    await user.paste('98-76 54321');
    expect(codeInput()).toHaveValue('987654');
  });

  it('wrong code: says how many attempts are left, announces it, keeps focus; going back keeps the email', async () => {
    const { user } = await toOtp(DEMO.student);
    await user.type(codeInput(), '111111');
    await user.click(screen.getByRole('button', { name: 'Verify and log in' }));
    expect(
      await screen.findByText('That code is not right. 4 attempts left.', {
        selector: 'p:not(.sr-only)',
      }),
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole('alert').some((a) => a.textContent?.includes('4 attempts left')),
    ).toBe(true);
    expect(codeInput()).toHaveFocus();
    await user.click(screen.getByRole('button', { name: 'Use a different email' }));
    expect(await screen.findByLabelText(/^Email/)).toHaveValue(DEMO.student);
  });

  it('locks the form after five wrong codes', async () => {
    const { user } = await toOtp(DEMO.student);
    for (let i = 0; i < 5; i++) {
      await user.clear(codeInput());
      await user.type(codeInput(), '000000');
      await user.click(screen.getByRole('button', { name: 'Verify and log in' }));
      await waitFor(() =>
        expect(screen.getByRole('button', { name: 'Verify and log in' })).not.toHaveAttribute(
          'aria-busy',
        ),
      );
    }
    expect((await screen.findAllByText(/Too many wrong codes/)).length).toBeGreaterThan(0);
    expect(codeInput()).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Verify and log in' })).toBeDisabled();
  });

  it('a short code is rejected before calling the server', async () => {
    const { user } = await toOtp(DEMO.student);
    await user.type(codeInput(), '123');
    await user.click(screen.getByRole('button', { name: 'Verify and log in' }));
    expect(
      await screen.findByText('Enter the 6-digit code from your email.', {
        selector: 'p:not(.sr-only)',
      }),
    ).toBeInTheDocument();
  });

  it('resend has a 30 s cooldown, then sends a new code', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await renderApp('/login');
    await user.type(await screen.findByLabelText(/^Email/), DEMO.student);
    await user.click(screen.getByRole('button', { name: 'Send code' }));
    await screen.findByRole('heading', { name: 'Enter your code' });
    expect(screen.getByRole('button', { name: /Resend code in \d+ s/ })).toBeDisabled();
    for (let i = 0; i < 31; i++) {
      await act(async () => {
        await vi.advanceTimersByTimeAsync(1000);
      });
    }
    const resend = await screen.findByRole('button', { name: 'Resend code' });
    expect(resend).toBeEnabled();
    await user.click(resend);
    expect(await screen.findByText('New code sent')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Resend code in \d+ s/ })).toBeDisabled();
    vi.useRealTimers();
  });

  it.each([
    ['student', DEMO.student, '/student/dashboard'],
    ['doctor', DEMO.doctor, '/doctor/dashboard'],
    ['verified company', DEMO.company, '/company/dashboard'],
    ['unverified company', DEMO.newco, '/company/dashboard'],
    ['admin', DEMO.admin, '/admin/dashboard'],
  ])(
    '%s lands on their own dashboard (the role comes from the account)',
    async (_n, email, dest) => {
      const { user, router } = await toOtp(email);
      await user.type(codeInput(), '123456');
      await user.click(screen.getByRole('button', { name: 'Verify and log in' }));
      await waitFor(() => expect(router.state.location.pathname).toBe(dest));
      expect(JSON.parse(sessionStorage.getItem('gradbridge.user')!).role).toBe(dest.split('/')[1]);
    },
  );

  it('honours ?next= after login, but never an external address', async () => {
    const a = await toOtp(DEMO.student, '/login?next=%2Fstudent%2Ftasks');
    await a.user.type(codeInput(), '123456');
    await a.user.click(screen.getByRole('button', { name: 'Verify and log in' }));
    await waitFor(() => expect(a.router.state.location.pathname).toBe('/student/tasks'));
    a.unmount();
    const b = await toOtp(DEMO.student, '/login?next=https%3A%2F%2Fevil.example');
    await b.user.type(codeInput(), '123456');
    await b.user.click(screen.getByRole('button', { name: 'Verify and log in' }));
    await waitFor(() => expect(b.router.state.location.pathname).toBe('/student/dashboard'));
  });
});

describe('Register', () => {
  it('shows student fields by default, company fields when chosen, and the invited-only note', async () => {
    const user = userEvent.setup();
    const { container } = await renderApp('/register');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Create your account' }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/Student/)).toBeChecked();
    expect(screen.getByLabelText(/Department/)).toBeInTheDocument();
    expect(screen.queryByLabelText(/Company name/)).not.toBeInTheDocument();
    expect(screen.getByText(/Invited accounts only/)).toBeInTheDocument();
    expect(screen.queryByLabelText(/Doctor/)).not.toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
    await user.click(screen.getByLabelText(/Company/));
    expect(await screen.findByLabelText(/Company name/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Work email/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Commercial registration number/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Website/)).toBeInTheDocument();
    expect(screen.queryByLabelText(/Department/)).not.toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it('validates a student: college email and department, focusing the first problem', async () => {
    const user = userEvent.setup();
    await renderApp('/register');
    await user.type(await screen.findByLabelText(/Your full name/), 'Sara Adel');
    await user.type(screen.getByLabelText(/College email/), 'sara@gmail.com');
    await user.click(screen.getByRole('button', { name: 'Create account and send code' }));
    expect(await screen.findByText(/Use your college email/)).toBeInTheDocument();
    expect(screen.getByText('Choose your department.')).toBeInTheDocument();
    expect(screen.getByLabelText(/College email/)).toHaveFocus();
  });

  it('creates a student, sends the code and lands on the student dashboard', async () => {
    const user = userEvent.setup();
    const { router } = await renderApp('/register');
    await user.type(await screen.findByLabelText(/Your full name/), 'Sara Adel');
    await user.type(screen.getByLabelText(/College email/), 'sara.adel@fci.kfs.edu.eg');
    await user.selectOptions(screen.getByLabelText(/Department/), 'Computer Science');
    await user.click(screen.getByRole('button', { name: 'Create account and send code' }));
    await screen.findByRole('heading', { level: 1, name: 'Enter your code' });
    await user.type(codeInput(), '123456');
    await user.click(screen.getByRole('button', { name: 'Verify and log in' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/student/dashboard'));
    expect(JSON.parse(sessionStorage.getItem('gradbridge.user')!)).toMatchObject({
      role: 'student',
      name: 'Sara Adel',
    });
  });

  it('creates a company that starts unverified', async () => {
    const user = userEvent.setup();
    const { router } = await renderApp('/register');
    await user.click(await screen.findByLabelText(/Company/));
    await user.type(await screen.findByLabelText(/Your full name/), 'Mo Adel');
    await user.type(screen.getByLabelText(/Work email/), 'mo@acme.example');
    await user.type(screen.getByLabelText(/Company name/), 'Acme Software');
    await user.type(screen.getByLabelText(/Commercial registration number/), 'CR-778');
    await user.type(screen.getByLabelText(/Website/), 'https://acme.example');
    expect(screen.getByText(/starts as Unverified/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Create account and send code' }));
    await screen.findByRole('heading', { level: 1, name: 'Enter your code' });
    await user.type(codeInput(), '123456');
    await user.click(screen.getByRole('button', { name: 'Verify and log in' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/company/dashboard'));
    expect(JSON.parse(sessionStorage.getItem('gradbridge.user')!)).toMatchObject({
      role: 'company',
      companyStatus: 'unverified',
    });
  });

  it('an email that already exists is reported on the email field', async () => {
    const user = userEvent.setup();
    await renderApp('/register');
    await user.type(await screen.findByLabelText(/Your full name/), 'Nour Hassan');
    await user.type(screen.getByLabelText(/College email/), DEMO.student);
    await user.selectOptions(screen.getByLabelText(/Department/), 'Computer Science');
    await user.click(screen.getByRole('button', { name: 'Create account and send code' }));
    expect(await screen.findByText(/already exists/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/College email/)).toHaveValue(DEMO.student);
  });

  it('the login link keeps ?next=', async () => {
    await renderApp('/register?next=%2Fprojects%2Fp-1');
    const link = await screen.findByRole('link', { name: 'Log in' });
    expect(within(screen.getByRole('main')).getByRole('link', { name: 'Log in' })).toBe(link);
    expect(link).toHaveAttribute('href', '/login?next=%2Fprojects%2Fp-1');
  });
});
