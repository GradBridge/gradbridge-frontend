import userEvent from '@testing-library/user-event';
import { screen } from '@testing-library/react';
import { Plus } from 'lucide-react';
import { renderUI, expectNoA11yViolations } from '@/test/utils';
import { Button } from './Button';

describe('Button', () => {
  it('renders all variants without a11y violations', async () => {
    const { container } = renderUI(
      <div>
        <Button variant="primary">Save</Button>
        <Button variant="secondary">Cancel</Button>
        <Button variant="tertiary">More</Button>
        <Button variant="danger">Remove</Button>
        <Button iconOnly aria-label="Add item">
          <Plus aria-hidden="true" />
        </Button>
      </div>,
    );
    await expectNoA11yViolations(container);
  });
  it('fires onClick and blocks it while loading', async () => {
    const onClick = vi.fn();
    const { rerender } = renderUI(<Button onClick={onClick}>Go</Button>);
    await userEvent.click(screen.getByRole('button', { name: 'Go' }));
    expect(onClick).toHaveBeenCalledTimes(1);
    rerender(
      <Button loading onClick={onClick}>
        Go
      </Button>,
    );
    expect(screen.getByRole('button')).toBeDisabled();
    expect(screen.getByRole('button')).toHaveAttribute('aria-busy', 'true');
  });
});
