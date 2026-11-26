import { render, screen } from '@testing-library/react';
import { axe } from 'vitest-axe';
import App from './App';

describe('App', () => {
  it('boots to the (placeholder) home page without a11y violations', async () => {
    const { container } = render(<App />);
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Browse projects' }),
    ).toBeInTheDocument();
    expect(await axe(container, { rules: { region: { enabled: false } } })).toHaveNoViolations();
  });
});
