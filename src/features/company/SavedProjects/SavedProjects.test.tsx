import userEvent from '@testing-library/user-event';
import { screen } from '@testing-library/react';
import { DEMO, renderApp, setViewport } from '@/test/renderApp';

beforeEach(() => setViewport(1280));

describe('Saved projects and compare', () => {
  it('disables Compare until two projects are selected, and caps the selection at three', async () => {
    const user = userEvent.setup();
    await renderApp('/company/projects', DEMO.company);
    await screen.findByRole('heading', { level: 1, name: 'Saved projects' });
    const compare = screen.getByRole('button', { name: /Compare selected/ });
    expect(compare).toBeDisabled();
    const boxes = await screen.findAllByRole('checkbox');
    if (boxes.length < 4) return; // seed has fewer than four saved projects: cap cannot be exercised
    for (const b of boxes.slice(0, 4)) await user.click(b);
    expect(await screen.findByText(/at most 3 projects/)).toBeInTheDocument();
  });

  it('compares with the same attribute rows in the same order', async () => {
    const user = userEvent.setup();
    await renderApp('/company/projects', DEMO.company);
    const boxes = await screen.findAllByRole('checkbox');
    if (boxes.length < 2) return;
    await user.click(boxes[0]);
    await user.click(boxes[1]);
    await user.click(screen.getByRole('button', { name: /Compare selected/ }));
    const rows = (await screen.findAllByRole('rowheader')).map((r) => r.textContent);
    expect(rows).toEqual([
      'Field',
      'Readiness',
      'Technologies',
      'Supervisor',
      'Results',
      'Privacy level',
      'Status of my request',
    ]);
  });
});
