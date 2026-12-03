import userEvent from '@testing-library/user-event';
import { screen } from '@testing-library/react';
import { renderUI, expectNoA11yViolations } from '@/test/utils';
import { Radio, RadioGroup } from './Radio';

describe('Radio', () => {
  it('works as a card group with arrow keys', async () => {
    const { container } = renderUI(
      <RadioGroup legend="Privacy" required>
        <Radio name="p" value="a" label="Public" description="Anyone" variant="card" />
        <Radio name="p" value="b" label="Private" description="Only you" variant="card" />
      </RadioGroup>,
    );
    await userEvent.click(screen.getByLabelText(/Public/));
    await userEvent.keyboard('{ArrowDown}');
    expect(screen.getByLabelText(/Private/)).toBeChecked();
    expect(screen.getByRole('group', { name: /Privacy/ })).toBeInTheDocument();
    await expectNoA11yViolations(container);
  });
});
