import userEvent from '@testing-library/user-event';
import { screen } from '@testing-library/react';
import { renderUI, expectNoA11yViolations } from '@/test/utils';
import { Dropdown } from './Dropdown';

describe('Dropdown', () => {
  it('opens with the keyboard, moves with arrows, selects, and Esc returns focus', async () => {
    const onRemove = vi.fn();
    const { container } = renderUI(
      <Dropdown
        label="Actions for Nour"
        items={[
          { id: 'leader', label: 'Make leader', onSelect: () => {} },
          { id: 'remove', label: 'Remove', onSelect: onRemove, danger: true },
        ]}
      />,
    );
    const trigger = screen.getByRole('button', { name: 'Actions for Nour' });
    trigger.focus();
    await userEvent.keyboard('{ArrowDown}');
    expect(screen.getByRole('menu')).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: 'Make leader' })).toHaveFocus();
    await expectNoA11yViolations(container);
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
    await userEvent.click(trigger);
    await userEvent.keyboard('{ArrowDown}{Enter}');
    expect(onRemove).toHaveBeenCalled();
  });
});
