import userEvent from '@testing-library/user-event';
import { screen } from '@testing-library/react';
import { renderUI, expectNoA11yViolations } from '@/test/utils';
import { Alert } from './Alert';

describe('Alert', () => {
  it('uses role=alert for errors and status otherwise, and dismisses', async () => {
    const onDismiss = vi.fn();
    const { container } = renderUI(
      <div>
        <Alert tone="error" title="Could not save" onDismiss={onDismiss}>
          Your changes were not saved.
        </Alert>
        <Alert tone="info" title="Heads up">
          Info text
        </Alert>
      </div>,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Could not save');
    expect(screen.getAllByRole('status')).toHaveLength(1);
    await userEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
    expect(onDismiss).toHaveBeenCalled();
    await expectNoA11yViolations(container);
  });
});
