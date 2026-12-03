import { screen } from '@testing-library/react';
import { Search } from 'lucide-react';
import { renderUI, expectNoA11yViolations } from '@/test/utils';
import { Input } from './Input';

describe('Input', () => {
  it('has a visible label, error wiring and no violations', async () => {
    const { container } = renderUI(
      <div>
        <Input label="Search" prefixIcon={<Search size={16} />} placeholder="Find…" />
        <Input label="Name" error="Name is required" required />
        <Input label="Locked" disabled hint="Cannot edit" />
      </div>,
    );
    expect(screen.getByLabelText(/^Name/)).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText('Locked')).toBeDisabled();
    await expectNoA11yViolations(container);
  });
});
