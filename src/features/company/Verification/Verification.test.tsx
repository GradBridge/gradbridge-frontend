import { screen } from '@testing-library/react';
import { configureAxe } from 'vitest-axe';
import { DEMO, renderApp, setViewport } from '@/test/renderApp';

const axe = configureAxe({ rules: { region: { enabled: false } } });
beforeEach(() => setViewport(1280));

describe('Company verification', () => {
  it('unverified: shows status, what is checked and the resubmit form', async () => {
    const { container } = await renderApp('/company/verification', DEMO.newco);
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Verification' }),
    ).toBeInTheDocument();
    expect(await screen.findByText('Status: Unverified')).toBeInTheDocument();
    expect(screen.getByText('Registration number', { selector: 'dt' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Send details to the college' })).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it('verified: no resubmit form', async () => {
    await renderApp('/company/verification', DEMO.company);
    expect(await screen.findByText('Status: Verified')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Send details to the college' }),
    ).not.toBeInTheDocument();
  });
});
