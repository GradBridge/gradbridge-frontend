import { render } from '@testing-library/react';
import { axe } from 'vitest-axe';
import App from './App';

describe('App scaffold', () => {
  it('renders without crashing and has no a11y violations', async () => {
    const { container } = render(<App />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
