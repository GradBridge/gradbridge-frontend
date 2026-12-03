import userEvent from '@testing-library/user-event';
import { screen, within } from '@testing-library/react';
import { DEMO, renderApp, setViewport } from '@/test/renderApp';

beforeEach(() => setViewport(1280));

describe('Company challenges', () => {
  it('unverified companies cannot post', async () => {
    await renderApp('/company/challenges', DEMO.newco);
    expect(
      await screen.findByText(/Only verified companies can post challenges/),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'New challenge' })).toBeDisabled();
  });

  it('requires title, description and deadline before sending for review', async () => {
    const user = userEvent.setup();
    await renderApp('/company/challenges', DEMO.company);
    await user.click(await screen.findByRole('button', { name: 'New challenge' }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Send for review' }));
    expect(await within(dialog).findByText(/clear title/)).toBeInTheDocument();
    expect(within(dialog).getByText(/Describe the challenge/)).toBeInTheDocument();
    expect(within(dialog).getByText('Choose a deadline.')).toBeInTheDocument();
  });

  it('shows received proposals under the selected challenge', async () => {
    const user = userEvent.setup();
    await renderApp('/company/challenges', DEMO.company);
    const btn = (await screen.findAllByRole('button', { name: /View proposals/ }))[0];
    await user.click(btn);
    expect(await screen.findByRole('heading', { name: /Proposals for/ })).toBeInTheDocument();
  });
});
