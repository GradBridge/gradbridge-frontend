import userEvent from '@testing-library/user-event';
import { screen, waitFor, within } from '@testing-library/react';
import { configureAxe } from 'vitest-axe';
import { DEMO, renderApp, setViewport } from '@/test/renderApp';

const axe = configureAxe({ rules: { region: { enabled: false } } });
beforeEach(() => setViewport(1280));

describe('Project details', () => {
  it('leads with Problem / Solution / Results and shows supervisor, team and allowed links only', async () => {
    const { container } = await renderApp('/projects/p-1');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'CareConnect AI' }),
    ).toBeInTheDocument();
    for (const h of ['Problem', 'Solution', 'Results'])
      expect(screen.getByRole('heading', { level: 2, name: h })).toBeInTheDocument();
    expect(screen.getByText('Verified by supervisor')).toBeInTheDocument();
    expect(screen.getByText('Dr. Dalia Ibrahim')).toBeInTheDocument();
    expect(screen.getByText('−38%')).toBeInTheDocument();
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: /Evidence and links/ }));
    expect(screen.getByRole('link', { name: /Source code/ })).toHaveAttribute(
      'href',
      expect.stringContaining('github.com'),
    );
    expect(screen.queryByText(/Defense slides/)).not.toBeInTheDocument(); // the team did not allow it
    expect(await axe(container)).toHaveNoViolations();
  });

  it('never shows student contact details', async () => {
    const user = userEvent.setup();
    await renderApp('/projects/p-1');
    await screen.findByRole('heading', { level: 1, name: 'CareConnect AI' });
    await user.click(screen.getByRole('button', { name: /Team \(/ }));
    expect(screen.getByRole('main').textContent).not.toMatch(/@fci\.kfs\.edu\.eg|\+20|phone/i);
  });

  it('visitor: "Log in to show interest" keeps the project as next', async () => {
    await renderApp('/projects/p-1');
    const link = await screen.findByRole('link', { name: 'Log in to show interest' });
    expect(link).toHaveAttribute('href', '/login?next=%2Fprojects%2Fp-1');
  });

  it('students, doctors and admins get no call to action', async () => {
    for (const as of [DEMO.student, DEMO.doctor, DEMO.admin]) {
      const { unmount } = await renderApp('/projects/p-1', as);
      await screen.findByRole('heading', { level: 1, name: 'CareConnect AI' });
      expect(screen.queryByRole('button', { name: /interested/i })).not.toBeInTheDocument();
      expect(screen.queryByText('Interested in this project?')).not.toBeInTheDocument();
      unmount();
    }
  });

  it('unverified company: disabled button, explanation and a link to Verification', async () => {
    const { container } = await renderApp('/projects/p-1', DEMO.newco);
    const btn = await screen.findByRole('button', { name: /I’m interested/ });
    expect(btn).toBeDisabled();
    expect(screen.getByText(/must be verified/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Check verification status' })).toHaveAttribute(
      'href',
      '/company/verification',
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it('verified company: confirm dialog explains the college relay, then a Pending banner appears', async () => {
    const user = userEvent.setup();
    await renderApp('/projects/p-3', DEMO.company);
    await user.click(await screen.findByRole('button', { name: /I’m interested/ }));
    const dialog = await screen.findByRole('dialog', { name: /Show interest in SupplySignal/ });
    expect(within(dialog).getByText(/never see their contact details/i)).toBeInTheDocument();
    await user.type(
      within(dialog).getByLabelText(/Message to the team/),
      'We would like to pilot this.',
    );
    await user.click(within(dialog).getByRole('button', { name: 'Send interest request' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(await screen.findByText('Interest request sent')).toBeInTheDocument();
    expect(screen.getByText('Pending')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /I’m interested/ })).not.toBeInTheDocument();
  });

  it('shows an existing request status instead of a second button', async () => {
    await renderApp('/projects/p-2', DEMO.company); // Nile already has a student_accepted request
    expect(await screen.findByText('Interest request sent')).toBeInTheDocument();
    expect(screen.getByText('Team accepted')).toBeInTheDocument();
  });

  it('privacy: a college-only project is Access denied for visitors, open for students', async () => {
    const { container } = await renderApp('/projects/p-7');
    expect(
      await screen.findByRole('heading', { level: 1, name: /not available to your account/i }),
    ).toBeInTheDocument();
    expect(within(screen.getByRole('main')).getByRole('link', { name: 'Log in' })).toHaveAttribute(
      'href',
      '/login?next=%2Fprojects%2Fp-7',
    );
    expect(await axe(container)).toHaveNoViolations();
    await renderApp('/projects/p-7', DEMO.student2);
    expect(
      await screen.findByRole('heading', { level: 1, name: 'StudyBuddy Planner' }),
    ).toBeInTheDocument();
  });

  it('a private project is denied to companies; an unknown id shows not found', async () => {
    await renderApp('/projects/p-8', DEMO.company);
    expect(
      await screen.findByRole('heading', { level: 1, name: /not available/i }),
    ).toBeInTheDocument();
    await renderApp('/projects/nope');
    expect(
      await screen.findByRole('heading', { level: 1, name: /could not find this project/i }),
    ).toBeInTheDocument();
  });
});
