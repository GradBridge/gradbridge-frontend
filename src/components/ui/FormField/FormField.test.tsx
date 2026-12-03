import { screen } from '@testing-library/react';
import { renderUI, expectNoA11yViolations } from '@/test/utils';
import { FormField } from './FormField';

describe('FormField', () => {
  it('links label, hint and error to the control', async () => {
    const { container } = renderUI(
      <FormField label="Email" hint="Use your college email" error="Required" required>
        {(c) => <input {...c} />}
      </FormField>,
    );
    const input = screen.getByLabelText(/Email/);
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input.getAttribute('aria-describedby')).toContain('-hint');
    expect(input.getAttribute('aria-describedby')).toContain('-error');
    expect(screen.getByText('Required')).toBeInTheDocument();
    await expectNoA11yViolations(container);
  });
});
