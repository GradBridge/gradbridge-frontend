import userEvent from '@testing-library/user-event';
import { screen, waitFor, within } from '@testing-library/react';
import { configureAxe } from 'vitest-axe';
import { DEMO, renderApp, setViewport } from '@/test/renderApp';
import { deadlineText } from './Challenges';

const axe = configureAxe({ rules: { region: { enabled: false } } });

describe('deadlineText', () => {
  it('says how many days are left and shows Closed after the deadline', () => {
    const day = 86400000;
    expect(deadlineText(new Date(Date.now() + 5 * day).toISOString())).toEqual({
      text: '5 days left',
      closed: false,
    });
    expect(deadlineText(new Date(Date.now() + day).toISOString()).text).toBe('1 day left');
    expect(deadlineText(new Date().toISOString())).toEqual({ text: 'Closes today', closed: false });
    expect(deadlineText(new Date(Date.now() - 3 * day).toISOString())).toEqual({
      text: 'Closed',
      closed: true,
    });
  });
});

describe('public challenges (desktop)', () => {
  beforeEach(() => setViewport(1280));

  it('lists only published, open challenges and shows the first in the detail pane', async () => {
    const { container } = await renderApp('/challenges');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Open challenges' }),
    ).toBeInTheDocument();
    const list = await screen.findByRole('list', { name: 'Open challenges' });
    expect(within(list).getAllByRole('button')).toHaveLength(1);
    expect(screen.getAllByText('Reduce missed clinic appointments').length).toBeGreaterThan(0);
    // pending (ch-2) and closed (ch-3) never appear
    expect(screen.queryByText(/soil moisture/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Summarise patient feedback/i)).not.toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 2, name: 'Reduce missed clinic appointments' }),
    ).toBeInTheDocument();
    expect(screen.getAllByText('Nile Health Labs').length).toBe(2); // list row + detail
    expect(screen.getAllByText(/\d+ days left/).length).toBeGreaterThan(0);
    expect(await axe(container)).toHaveNoViolations();
  });

  it('visitor: the only action is Log in (with next); no proposal form', async () => {
    await renderApp('/challenges/ch-1');
    const main = within(await screen.findByRole('main'));
    const login = await main.findByRole('link', { name: 'Log in' });
    expect(login).toHaveAttribute('href', '/login?next=%2Fchallenges%2Fch-1');
    expect(main.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it('closed or pending challenges reached by URL say they are not open', async () => {
    await renderApp('/challenges/ch-3');
    expect(
      await screen.findByRole('heading', { name: 'This challenge is not open' }),
    ).toBeInTheDocument();
    await renderApp('/challenges/ch-2');
    expect(
      await screen.findByRole('heading', { name: 'This challenge is not open' }),
    ).toBeInTheDocument();
  });

  it('logged-in students are redirected to their own Opportunities page', async () => {
    const { router } = await renderApp('/challenges', DEMO.student);
    await waitFor(() =>
      expect(router.state.location.pathname).toBe('/student/opportunities/challenges'),
    );
  });

  it('companies see the challenge read-only, without a Log in action', async () => {
    await renderApp('/challenges/ch-1', DEMO.company);
    await screen.findByRole('heading', { level: 2, name: 'Reduce missed clinic appointments' });
    expect(
      within(screen.getByRole('main')).queryByRole('link', { name: 'Log in' }),
    ).not.toBeInTheDocument();
  });
});

describe('public challenges (mobile)', () => {
  it('shows the list first, then the detail with a Back button', async () => {
    setViewport(390);
    const user = userEvent.setup();
    const { router } = await renderApp('/challenges');
    const list = await screen.findByRole('list', { name: 'Open challenges' });
    await user.click(
      within(list).getByRole('button', { name: /Reduce missed clinic appointments/ }),
    );
    await waitFor(() => expect(router.state.location.pathname).toBe('/challenges/ch-1'));
    expect(
      await screen.findByRole('heading', { level: 2, name: 'Reduce missed clinic appointments' }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Back to challenges' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/challenges'));
    expect(await screen.findByRole('list', { name: 'Open challenges' })).toBeInTheDocument();
    setViewport(1280);
  });
});
