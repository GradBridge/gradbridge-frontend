import userEvent from '@testing-library/user-event';
import { screen, waitFor, within } from '@testing-library/react';
import { DEMO, renderApp, setViewport } from '@/test/renderApp';

beforeEach(() => setViewport(1280));

describe('Doctor meetings', () => {
  it('shows the Students / Teams page with the Sunday 11:00 meeting', async () => {
    await renderApp('/doctor/meetings', DEMO.doctor);
    expect(await screen.findByRole('heading', { level: 1, name: 'Students / Teams' })).toBeInTheDocument();
    expect(await screen.findAllByText('Sunday')).not.toHaveLength(0);
    expect(screen.getAllByText('11:00').length).toBeGreaterThan(0);
  });

  it('validates the form inline and saves a meeting', async () => {
    const user = userEvent.setup();
    await renderApp('/doctor/meetings', DEMO.doctor);
    await user.click(await screen.findByRole('button', { name: 'Set meeting' }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Save meeting' }));
    expect(await within(dialog).findByText('Choose a team.')).toBeInTheDocument();
    await user.selectOptions(within(dialog).getByLabelText(/Team/), within(dialog).getAllByRole('option')[1]);
    await user.type(within(dialog).getByLabelText(/Location or link/), 'Lab 3');
    await user.click(within(dialog).getByRole('button', { name: 'Save meeting' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(await screen.findAllByText('Reminder scheduled')).not.toHaveLength(0);
  });
});
