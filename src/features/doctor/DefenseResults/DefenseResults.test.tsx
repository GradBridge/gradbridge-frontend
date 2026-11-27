import { screen } from '@testing-library/react';
import { configureAxe } from 'vitest-axe';
import { DEMO, renderApp, setViewport } from '@/test/renderApp';

const axe = configureAxe({ rules: { region: { enabled: false } } });
beforeEach(() => setViewport(1280));

describe('Defense results', () => {
  it('shows both tables and the recorded results', async () => {
    const { container } = await renderApp('/doctor/defense', DEMO.doctor);
    expect(await screen.findByRole('heading', { level: 1, name: 'Defense results' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Waiting for a defense result' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Recorded results' })).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });
});
