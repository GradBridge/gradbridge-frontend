import { screen } from '@testing-library/react';
import { renderUI, expectNoA11yViolations } from '@/test/utils';
import { Textarea } from './Textarea';

describe('Textarea', () => {
  it('renders label + hint + error accessibly', async () => {
    const { container } = renderUI(<Textarea label="Notes" hint="Optional" error="Too short" />);
    expect(screen.getByLabelText('Notes')).toHaveAttribute('aria-invalid', 'true');
    await expectNoA11yViolations(container);
  });
});
