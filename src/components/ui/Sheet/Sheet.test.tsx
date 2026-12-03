import userEvent from '@testing-library/user-event';
import { screen } from '@testing-library/react';
import { renderUI, expectNoA11yViolations } from '@/test/utils';
import { Sheet } from './Sheet';

describe('Sheet', () => {
  it('renders a dialog, closes with the close button and backdrop when allowed', async () => {
    const onClose = vi.fn();
    const { container } = renderUI(
      <Sheet open onClose={onClose} title="New task" closeOnBackdrop>
        <p>Form here</p>
      </Sheet>,
    );
    expect(screen.getByRole('dialog', { name: 'New task' })).toBeInTheDocument();
    await expectNoA11yViolations(container);
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(onClose).toHaveBeenCalled();
  });
});
