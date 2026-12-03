import userEvent from '@testing-library/user-event';
import { screen } from '@testing-library/react';
import { renderUI, expectNoA11yViolations } from '@/test/utils';
import { Accordion } from './Accordion';

const items = [
  { id: 'a', title: 'How it is calculated', content: <p>Panel A</p> },
  { id: 'b', title: 'Who sees what', content: <p>Panel B</p> },
];

describe('Accordion', () => {
  it('single mode keeps one panel open and reports aria-expanded', async () => {
    const { container } = renderUI(<Accordion items={items} />);
    const a = screen.getByRole('button', { name: /How it is calculated/ });
    const b = screen.getByRole('button', { name: /Who sees what/ });
    await userEvent.click(a);
    expect(a).toHaveAttribute('aria-expanded', 'true');
    await userEvent.click(b);
    expect(a).toHaveAttribute('aria-expanded', 'false');
    expect(b).toHaveAttribute('aria-expanded', 'true');
    await expectNoA11yViolations(container);
  });
  it('multiple mode allows several open', async () => {
    renderUI(<Accordion items={items} type="multiple" defaultOpen={['a']} />);
    await userEvent.click(screen.getByRole('button', { name: /Who sees what/ }));
    expect(screen.getAllByRole('button', { expanded: true })).toHaveLength(2);
  });
});
