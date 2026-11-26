import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { configureAxe } from 'vitest-axe';
import { ToastProvider } from '@/components/ui';
import DevUI from './DevUI';

const axe = configureAxe({ rules: { region: { enabled: false } } });

describe('/dev/ui showcase', () => {
  it('renders every component with 0 axe violations', async () => {
    const { container } = render(
      <MemoryRouter>
        <ToastProvider>
          <DevUI />
        </ToastProvider>
      </MemoryRouter>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
