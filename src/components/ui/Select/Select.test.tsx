import userEvent from '@testing-library/user-event';
import { screen } from '@testing-library/react';
import { renderUI, expectNoA11yViolations } from '@/test/utils';
import { Select } from './Select';

describe('Select', () => {
  it('selects an option and has no violations', async () => {
    const { container } = renderUI(
      <Select label="Field" error="Pick one">
        <option value="">Choose…</option>
        <option value="AI">AI</option>
      </Select>,
    );
    await userEvent.selectOptions(screen.getByLabelText('Field'), 'AI');
    expect(screen.getByLabelText('Field')).toHaveValue('AI');
    await expectNoA11yViolations(container);
  });
});
