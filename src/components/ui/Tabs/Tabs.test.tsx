import userEvent from '@testing-library/user-event';
import { screen } from '@testing-library/react';
import { renderUI, expectNoA11yViolations } from '@/test/utils';
import { Tabs } from './Tabs';

const tabs = [
  { id: 'a', label: 'Overview', content: <p>Overview panel</p> },
  { id: 'b', label: 'Timeline', content: <p>Timeline panel</p> },
  { id: 'c', label: 'Participation', content: <p>Participation panel</p> },
];

describe('Tabs', () => {
  it('uses roving tabindex and arrow keys', async () => {
    const { container } = renderUI(<Tabs tabs={tabs} label="Progress views" />);
    const first = screen.getByRole('tab', { name: 'Overview' });
    expect(first).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: 'Timeline' })).toHaveAttribute('tabindex', '-1');
    first.focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'Timeline' })).toHaveFocus();
    expect(screen.getByText('Timeline panel')).toBeVisible();
    await userEvent.keyboard('{End}');
    expect(screen.getByRole('tab', { name: 'Participation' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await expectNoA11yViolations(container);
  });
  it('supports controlled mode', async () => {
    const onChange = vi.fn();
    renderUI(<Tabs tabs={tabs} value="a" onChange={onChange} label="Views" />);
    await userEvent.click(screen.getByRole('tab', { name: 'Timeline' }));
    expect(onChange).toHaveBeenCalledWith('b');
    expect(screen.getByRole('tab', { name: 'Overview' })).toHaveAttribute('aria-selected', 'true');
  });
});
