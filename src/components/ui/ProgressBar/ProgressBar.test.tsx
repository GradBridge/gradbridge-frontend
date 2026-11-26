import { screen } from '@testing-library/react';
import { renderUI, expectNoA11yViolations } from '@/test/utils';
import { ProgressBar } from './ProgressBar';

describe('ProgressBar', () => {
  it('exposes aria-valuenow and shows the value as text', async () => {
    const { container } = renderUI(
      <ProgressBar value={62} label="Overall progress" tone="warning" />,
    );
    expect(screen.getByRole('progressbar', { name: 'Overall progress' })).toHaveAttribute(
      'aria-valuenow',
      '62',
    );
    expect(screen.getByText('62%')).toBeInTheDocument();
    await expectNoA11yViolations(container);
  });
  it('clamps out-of-range values', () => {
    renderUI(<ProgressBar value={140} label="x" />);
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '100');
  });
});
