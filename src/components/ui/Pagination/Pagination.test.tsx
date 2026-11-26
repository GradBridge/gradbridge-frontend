import userEvent from '@testing-library/user-event';
import { screen } from '@testing-library/react';
import { renderUI, expectNoA11yViolations } from '@/test/utils';
import { Pagination } from './Pagination';

describe('Pagination', () => {
  it('shows "Showing x–y of z", marks current page and navigates', async () => {
    const onPageChange = vi.fn();
    const { container } = renderUI(
      <Pagination page={2} pageSize={6} total={20} onPageChange={onPageChange} />,
    );
    expect(screen.getByText('Showing 7–12 of 20')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Page 2' })).toHaveAttribute('aria-current', 'page');
    await userEvent.click(screen.getByRole('button', { name: /Next/ }));
    expect(onPageChange).toHaveBeenCalledWith(3);
    await expectNoA11yViolations(container);
  });
  it('disables Previous on the first page', () => {
    renderUI(<Pagination page={1} pageSize={6} total={20} onPageChange={() => {}} />);
    expect(screen.getByRole('button', { name: /Previous/ })).toBeDisabled();
  });
});
