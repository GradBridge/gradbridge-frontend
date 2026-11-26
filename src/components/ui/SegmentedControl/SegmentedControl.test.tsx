import userEvent from '@testing-library/user-event';
import { screen } from '@testing-library/react';
import { renderUI, expectNoA11yViolations } from '@/test/utils';
import { SegmentedControl } from './SegmentedControl';

const options = [
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
];

describe('SegmentedControl', () => {
  it('changes with arrow keys and has no violations', async () => {
    const onChange = vi.fn();
    const { container } = renderUI(
      <SegmentedControl options={options} label="Filter reviews" onChange={onChange} />,
    );
    screen.getByLabelText('Pending').focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(onChange).toHaveBeenCalledWith('approved');
    expect(screen.getByRole('radiogroup', { name: 'Filter reviews' })).toBeInTheDocument();
    await expectNoA11yViolations(container);
  });
});
