import userEvent from '@testing-library/user-event';
import { screen, waitFor, within } from '@testing-library/react';
import { configureAxe } from 'vitest-axe';
import { DEMO, renderApp, setViewport } from '@/test/renderApp';

const axe = configureAxe({ rules: { region: { enabled: false } } });
const names = () => screen.queryAllByRole('heading', { level: 3 }).map((h) => h.textContent);

beforeEach(() => setViewport(1280));

describe('Home / Browse', () => {
  it('shows the promise as the single h1 and only public published projects to visitors', async () => {
    const { container } = await renderApp('/');
    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Real graduation projects, verified by doctors.',
      }),
    ).toBeInTheDocument();
    expect(await screen.findByText('5 projects')).toBeInTheDocument();
    const shown = names();
    expect(shown).toContain('CareConnect AI');
    for (const hidden of ['PulseFit IoT', 'StudyBuddy Planner', 'Hospital Bed Tracker'])
      expect(shown).not.toContain(hidden);
    expect(screen.getAllByText('Verified by supervisor').length).toBeGreaterThan(0);
    expect(screen.getByRole('main').textContent).not.toMatch(/@fci\.kfs\.edu\.eg/);
    expect(await axe(container)).toHaveNoViolations();
  });

  it('search is debounced, synced to the URL and combines with the field filter', async () => {
    const user = userEvent.setup();
    const { router } = await renderApp('/');
    await screen.findByText('5 projects');
    await user.type(screen.getByRole('searchbox', { name: /Search by problem/ }), 'irrigation');
    await waitFor(() => expect(router.state.location.search).toContain('q=irrigation'));
    expect(await screen.findByText('1 project')).toBeInTheDocument();
    expect(names()).toEqual(['Smart Irrigation Monitor']);
    expect(
      screen.getByRole('button', { name: 'Remove filter: Search: irrigation' }),
    ).toBeInTheDocument();

    await user.click(screen.getByLabelText('AI'));
    await waitFor(() => expect(router.state.location.search).toContain('field=AI'));
    expect(await screen.findByRole('heading', { name: 'No projects match' })).toBeInTheDocument();
  });

  it('reads filters from the URL on load', async () => {
    await renderApp('/?q=clinic&field=AI');
    expect(await screen.findByText('1 project')).toBeInTheDocument();
    expect(names()).toEqual(['CareConnect AI']);
    expect(screen.getByRole('searchbox', { name: /Search by problem/ })).toHaveValue('clinic');
    expect(screen.getByLabelText('AI')).toBeChecked();
  });

  it('no-results state has exactly one action, Reset filters, which restores the list', async () => {
    const user = userEvent.setup();
    const { router, container } = await renderApp('/?q=zzzz');
    const empty = await screen.findByRole('heading', { name: 'No projects match' });
    expect(empty).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
    const buttons = within(empty.parentElement as HTMLElement).getAllByRole('button');
    expect(buttons).toHaveLength(1);
    await user.click(buttons[0]);
    expect(await screen.findByText('5 projects')).toBeInTheDocument();
    expect(router.state.location.search).toBe('');
    expect(screen.getByRole('searchbox', { name: /Search by problem/ })).toHaveValue('');
  });

  it('the readiness filter works and shows a removable chip', async () => {
    const user = userEvent.setup();
    await renderApp('/');
    await screen.findByText('5 projects');
    await user.selectOptions(screen.getByLabelText('Readiness'), 'ready_to_try');
    expect(await screen.findByText('2 projects')).toBeInTheDocument();
    await user.click(
      screen.getByRole('button', { name: 'Remove filter: Readiness: Ready to try' }),
    );
    expect(await screen.findByText('5 projects')).toBeInTheDocument();
  });

  it('the privacy level decides who sees what', async () => {
    await renderApp('/', DEMO.student2);
    expect(await screen.findByText('7 projects')).toBeInTheDocument(); // + college-only + companies-after-approval
    expect(screen.queryByText('Hospital Bed Tracker')).not.toBeInTheDocument();
  });

  it('verified companies also see companies_after_approval projects; unverified ones do not', async () => {
    await renderApp('/', DEMO.company);
    expect(await screen.findByText('6 projects')).toBeInTheDocument();
    await renderApp('/', DEMO.newco);
    expect(await screen.findByText('5 projects')).toBeInTheDocument();
  });

  it('paginates and keeps the page in the URL', async () => {
    const user = userEvent.setup();
    const { router } = await renderApp('/', DEMO.student2);
    expect(await screen.findByText('Showing 1–6 of 7')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Next/ }));
    await waitFor(() => expect(router.state.location.search).toBe('?page=2'));
    expect(await screen.findByText('Showing 7–7 of 7')).toBeInTheDocument();
  });

  it('every card is one link to its project', async () => {
    await renderApp('/');
    await screen.findByText('5 projects');
    const link = screen.getByRole('link', { name: /CareConnect AI/ });
    expect(link).toHaveAttribute('href', '/projects/p-1');
  });

  it('shows an error state with Try again when loading fails', async () => {
    window.history.pushState({}, '', '/?fail=1');
    const rnd = vi.spyOn(Math, 'random').mockReturnValue(0.01);
    await renderApp('/');
    expect(await screen.findByRole('alert')).toHaveTextContent(/Nothing was changed/);
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
    rnd.mockRestore();
    window.history.pushState({}, '', '/');
  });
});
