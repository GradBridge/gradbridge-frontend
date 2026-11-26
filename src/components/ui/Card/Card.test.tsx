import { screen } from '@testing-library/react';
import { renderUI, expectNoA11yViolations } from '@/test/utils';
import { Card } from './Card';

describe('Card', () => {
  it('renders slots and a clickable card is one link', async () => {
    const { container } = renderUI(
      <div>
        <Card header="Header" footer="Footer">
          Body
        </Card>
        <Card to="/projects/1">Clickable card</Card>
      </div>,
    );
    expect(screen.getByRole('link', { name: 'Clickable card' })).toHaveAttribute(
      'href',
      '/projects/1',
    );
    await expectNoA11yViolations(container);
  });
});
