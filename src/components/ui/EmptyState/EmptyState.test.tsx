import { screen } from '@testing-library/react';
import { renderUI, expectNoA11yViolations } from '@/test/utils';
import { EmptyState } from './EmptyState';
import { Button } from '../Button/Button';

describe('EmptyState', () => {
  it('shows title, explanation and one action', async () => {
    const { container } = renderUI(
      <EmptyState
        title="No projects match"
        description="Try removing a filter."
        action={<Button variant="primary">Reset filters</Button>}
      />,
    );
    expect(screen.getByRole('heading', { name: 'No projects match' })).toBeInTheDocument();
    expect(screen.getAllByRole('button')).toHaveLength(1);
    await expectNoA11yViolations(container);
  });
});
