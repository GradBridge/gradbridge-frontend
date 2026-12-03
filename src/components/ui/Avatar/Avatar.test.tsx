import { screen } from '@testing-library/react';
import { renderUI, expectNoA11yViolations } from '@/test/utils';
import { Avatar, initials } from './Avatar';

describe('Avatar', () => {
  it('computes initials, skipping titles', () => {
    expect(initials('Dr. Dalia Ibrahim')).toBe('DI');
    expect(initials('Nour')).toBe('N');
  });
  it('has an accessible name', async () => {
    const { container } = renderUI(<Avatar name="Nour Hassan" size="lg" />);
    expect(screen.getByRole('img', { name: 'Nour Hassan' })).toBeInTheDocument();
    await expectNoA11yViolations(container);
  });
});
