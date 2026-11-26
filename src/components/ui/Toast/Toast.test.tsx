import userEvent from '@testing-library/user-event';
import { screen } from '@testing-library/react';
import { renderUI, expectNoA11yViolations } from '@/test/utils';
import { useToast } from '@/hooks/useToast';

function Demo() {
  const toast = useToast();
  return (
    <button type="button" onClick={() => toast.success('Saved', 'Preferences updated')}>
      Save
    </button>
  );
}

describe('Toast', () => {
  it('announces in a polite live region and can be dismissed', async () => {
    const { container } = renderUI(<Demo />);
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    const region = screen.getByRole('region', { name: 'Notifications' });
    expect(region).toHaveAttribute('aria-live', 'polite');
    expect(screen.getByText('Preferences updated')).toBeInTheDocument();
    await expectNoA11yViolations(container);
    await userEvent.click(screen.getByRole('button', { name: /Dismiss: Saved/ }));
    expect(screen.queryByText('Preferences updated')).not.toBeInTheDocument();
  });
});
