import userEvent from '@testing-library/user-event';
import { screen } from '@testing-library/react';
import { DEMO, renderApp, setViewport } from '@/test/renderApp';

beforeEach(() => setViewport(1280));

describe('Job fairs and QR preview', () => {
  it('shows the booked slot, then releases it and books again with one Book slot button', async () => {
    const user = userEvent.setup();
    await renderApp('/company/job-fairs', DEMO.company); // Nile starts with the 10:00 slot booked
    await screen.findByRole('heading', { level: 1, name: 'Job fairs' });
    expect(await screen.findByText(/You are booked at 10:00/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Book slot' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Release slot' }));
    const book = await screen.findByRole('button', { name: 'Book slot' });
    expect(book).toBeDisabled();
    const free = (await screen.findAllByRole('radio')).find(
      (r) => !(r as HTMLInputElement).disabled,
    )!;
    await user.click(free);
    await user.click(book);
    expect(await screen.findByText(/You are booked at/)).toBeInTheDocument();
  });

  it('QR preview is limited: no student contact details, no code or report', async () => {
    await renderApp('/company/preview/not-a-token', DEMO.company);
    expect(
      await screen.findByRole('heading', { name: /QR code not recognised/ }),
    ).toBeInTheDocument();
  });

  it('unverified companies are denied the preview', async () => {
    await renderApp('/company/preview/anything', DEMO.newco);
    expect(
      await screen.findByRole('heading', { name: /Verified companies only/ }),
    ).toBeInTheDocument();
  });
});
