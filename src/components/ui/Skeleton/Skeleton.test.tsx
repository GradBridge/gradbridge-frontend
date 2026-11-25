import { renderUI, expectNoA11yViolations } from '@/test/utils';
import { Skeleton } from './Skeleton';

describe('Skeleton', () => {
  it('is hidden from assistive tech and has no violations', async () => {
    const { container } = renderUI(
      <div>
        <Skeleton variant="text" lines={3} />
        <Skeleton variant="rect" />
        <Skeleton variant="circle" />
      </div>,
    );
    expect(container.querySelectorAll('[aria-hidden="true"]').length).toBeGreaterThan(0);
    await expectNoA11yViolations(container);
  });
});
