import { screen } from '@testing-library/react';
import { renderUI, expectNoA11yViolations } from '@/test/utils';
import { Badge } from './Badge';

describe('Badge', () => {
  it('always shows text for each tone', async () => {
    const { container } = renderUI(
      <div>
        {(['success', 'warning', 'danger', 'info', 'neutral'] as const).map((t) => (
          <Badge key={t} tone={t}>{`Tone ${t}`}</Badge>
        ))}
      </div>,
    );
    expect(screen.getByText('Tone danger')).toBeInTheDocument();
    await expectNoA11yViolations(container);
  });
});
