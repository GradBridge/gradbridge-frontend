import { screen } from '@testing-library/react';
import { renderUI, expectNoA11yViolations } from '@/test/utils';
import { Stepper } from './Stepper';

const steps = [
  { id: 'info', label: 'Information' },
  { id: 'files', label: 'Files' },
  { id: 'privacy', label: 'Privacy' },
  { id: 'review', label: 'Review' },
];

describe('Stepper', () => {
  it('marks the current step with aria-current and writes state as text', async () => {
    const { container } = renderUI(<Stepper steps={steps} current={1} />);
    const items = screen.getAllByRole('listitem');
    expect(items[1]).toHaveAttribute('aria-current', 'step');
    expect(items[0]).not.toHaveAttribute('aria-current');
    expect(screen.getByText(/\(completed\)/)).toBeInTheDocument();
    await expectNoA11yViolations(container);
  });
});
