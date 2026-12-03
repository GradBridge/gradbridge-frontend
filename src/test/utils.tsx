import type { ReactElement } from 'react';
import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { configureAxe } from 'vitest-axe';
import { ToastProvider } from '@/components/ui/Toast/Toast';

// Component fragments are not whole pages, so the page-level `region` rule is off here.
const axe = configureAxe({ rules: { region: { enabled: false } } });

export function renderUI(ui: ReactElement, route = '/') {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <ToastProvider>{ui}</ToastProvider>
    </MemoryRouter>,
  );
}

/** Asserts there are no axe violations in the rendered container (and document for portals). */
export async function expectNoA11yViolations(container: HTMLElement) {
  const results = await axe(document.body.contains(container) ? document.body : container);
  expect(results).toHaveNoViolations();
}
