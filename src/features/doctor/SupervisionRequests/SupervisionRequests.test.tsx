import userEvent from '@testing-library/user-event';
import { screen, within } from '@testing-library/react';
import { DEMO, renderApp, setViewport } from '@/test/renderApp';

beforeEach(() => setViewport(1280));

describe('Supervision requests', () => {
  it('lists requests, accepts one and notifies the team', async () => {
    const user = userEvent.setup();
    await renderApp('/doctor/requests', DEMO.doctor);
    await screen.findByRole('heading', { level: 1, name: 'Supervision requests' });
    const list = await screen.findByRole('list', { name: 'Supervision requests' });
    await user.click(within(list).getByRole('button', { name: /Parking Radar/ }));
    await user.click(await screen.findByRole('button', { name: 'Accept' }));
    expect(await screen.findByText(/You supervise this team/)).toBeInTheDocument();
  });

  it('declining needs a reason and goes through a confirm dialog with a specific verb', async () => {
    const user = userEvent.setup();
    await renderApp('/doctor/requests', DEMO.doctor);
    const list = await screen.findByRole('list', { name: 'Supervision requests' });
    await user.click(within(list).getByRole('button', { name: /Recipe Lens/ }));
    await user.click(await screen.findByRole('button', { name: 'Decline' }));
    const dialog = await screen.findByRole('dialog');
    const confirm = within(dialog).getByRole('button', { name: 'Decline request' });
    expect(confirm).toBeDisabled();
    await user.type(within(dialog).getByLabelText(/Reason/), 'No capacity this term');
    expect(confirm).toBeEnabled();
    await user.click(confirm);
    expect(await screen.findByText('You declined this request.')).toBeInTheDocument();
  });
});
