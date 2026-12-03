import userEvent from '@testing-library/user-event';
import { screen } from '@testing-library/react';
import { useState } from 'react';
import { renderUI, expectNoA11yViolations } from '@/test/utils';
import { Switch } from './Switch';

function Demo() {
  const [on, setOn] = useState(false);
  return <Switch label="Email alerts" description="Weekly digest" checked={on} onChange={setOn} />;
}

describe('Switch', () => {
  it('exposes role=switch and toggles with keyboard', async () => {
    const { container } = renderUI(<Demo />);
    const sw = screen.getByRole('switch', { name: 'Email alerts' });
    expect(sw).toHaveAttribute('aria-checked', 'false');
    sw.focus();
    await userEvent.keyboard('{Enter}');
    expect(sw).toHaveAttribute('aria-checked', 'true');
    await expectNoA11yViolations(container);
  });
});
