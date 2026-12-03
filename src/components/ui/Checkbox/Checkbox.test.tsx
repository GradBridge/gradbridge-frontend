import userEvent from '@testing-library/user-event';
import { screen } from '@testing-library/react';
import { renderUI, expectNoA11yViolations } from '@/test/utils';
import { Checkbox } from './Checkbox';

describe('Checkbox', () => {
  it('toggles and has no violations', async () => {
    const { container } = renderUI(
      <div>
        <Checkbox label="I agree" error="You must agree" />
        <Checkbox label="Disabled" disabled />
      </div>,
    );
    await userEvent.click(screen.getByLabelText('I agree'));
    expect(screen.getByLabelText('I agree')).toBeChecked();
    await expectNoA11yViolations(container);
  });
});
