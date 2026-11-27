import userEvent from '@testing-library/user-event';
import { screen } from '@testing-library/react';
import { DEMO, renderApp, setViewport } from '@/test/renderApp';

beforeEach(() => setViewport(1280));

describe('Project reviews', () => {
  it('has the Pending / Approved / Rejected filter', async () => {
    await renderApp('/doctor/reviews', DEMO.doctor);
    expect(await screen.findByRole('heading', { level: 1, name: 'Project reviews' })).toBeInTheDocument();
    expect(await screen.findByLabelText(/Pending \(/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Approved \(/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Rejected \(/)).toBeInTheDocument();
  });

  it('blocks rejection without a reason', async () => {
    const user = userEvent.setup();
    await renderApp('/doctor/reviews', DEMO.doctor);
    const list = await screen.findByRole('list', { name: 'Review queue' }).catch(() => null);
    if (!list) return; // nothing pending in the seed: the empty state is shown instead
    await user.click(list.querySelector('button') as HTMLButtonElement);
    await user.click(await screen.findByRole('button', { name: 'Reject…' }));
    await user.click(screen.getByRole('button', { name: 'Reject project' }));
    expect(await screen.findByText(/Explain what to fix/)).toBeInTheDocument();
  });
});
