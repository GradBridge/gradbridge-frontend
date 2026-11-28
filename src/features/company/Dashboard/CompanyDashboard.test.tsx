import { screen } from '@testing-library/react';
import { configureAxe } from 'vitest-axe';
import { DEMO, renderApp, setViewport } from '@/test/renderApp';

const axe = configureAxe({ rules: { region: { enabled: false } } });
beforeEach(() => setViewport(1280));

describe('Company dashboard', () => {
  it('verified company sees three metrics and the Verified badge', async () => {
    const { container } = await renderApp('/company/dashboard', DEMO.company);
    expect(await screen.findByRole('heading', { level: 1, name: /Welcome/ })).toBeInTheDocument();
    expect(screen.getByText('Saved projects')).toBeInTheDocument();
    expect(screen.getByText('Contact requests')).toBeInTheDocument();
    expect(screen.getAllByText('Active challenges').length).toBeGreaterThan(0); // metric card + section heading
    expect(await screen.findAllByText(/Verified/)).not.toHaveLength(0);
    expect(await axe(container)).toHaveNoViolations();
  });

  it('unverified company is prompted to complete verification', async () => {
    await renderApp('/company/dashboard', DEMO.newco);
    expect(await screen.findByText('Verification needed')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Complete verification' })).toBeInTheDocument();
  });
});
