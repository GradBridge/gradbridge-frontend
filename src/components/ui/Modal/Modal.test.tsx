import userEvent from '@testing-library/user-event';
import { screen } from '@testing-library/react';
import { useState } from 'react';
import { renderUI, expectNoA11yViolations } from '@/test/utils';
import { Modal } from './Modal';
import { Button } from '../Button/Button';

function Demo() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)}>Open</Button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Remove member"
        footer={<Button variant="danger">Remove</Button>}
      >
        <p>Are you sure?</p>
        <input aria-label="Reason" />
      </Modal>
    </>
  );
}

describe('Modal', () => {
  it('is a labelled dialog, traps focus, closes on Esc and returns focus', async () => {
    const { container } = renderUI(<Demo />);
    const opener = screen.getByRole('button', { name: 'Open' });
    await userEvent.click(opener);
    const dialog = screen.getByRole('dialog', { name: 'Remove member' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    // Focus starts inside, Tab cycles inside
    expect(dialog).toContainElement(document.activeElement as HTMLElement);
    for (let i = 0; i < 6; i++) {
      await userEvent.tab();
      expect(dialog).toContainElement(document.activeElement as HTMLElement);
    }
    await expectNoA11yViolations(container);
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
  });
});
