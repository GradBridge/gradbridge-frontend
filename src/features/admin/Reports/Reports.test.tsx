import userEvent from '@testing-library/user-event';
import { act, screen, within } from '@testing-library/react';
import { configureAxe } from 'vitest-axe';
import { DEMO, renderApp, setViewport } from '@/test/renderApp';
import { db } from '@/services/mock/db';
import { DEPARTMENTS } from '@/types';

const axe = configureAxe({ rules: { region: { enabled: false } } });
const chart = (title: string) => screen.getByRole('figure', { name: title });
const valuesOf = (title: string) =>
  within(within(chart(title)).getByRole('list', { name: `${title}: values` }))
    .getAllByRole('listitem')
    .map((li) => ({
      label: li.querySelector('span')!.textContent!,
      numbers: Array.from(li.querySelectorAll('strong')).map((s) => Number(s.textContent)),
    }));

beforeEach(() => setViewport(1280));

describe('Admin · Reports', () => {
  it('shows three charts and passes axe', async () => {
    const { container } = await renderApp('/admin/reports', DEMO.admin);
    expect(await screen.findByRole('heading', { level: 1, name: 'Reports' })).toBeInTheDocument();
    for (const t of ['Projects per department', 'Most-used technologies', 'Event results'])
      expect(await screen.findByRole('figure', { name: t })).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it('projects per department equal what the mock db holds, with the value next to every bar', async () => {
    await renderApp('/admin/reports', DEMO.admin);
    await screen.findByRole('figure', { name: 'Projects per department' });
    const rows = valuesOf('Projects per department');
    expect(rows.map((r) => r.label)).toEqual([...DEPARTMENTS]);
    for (const r of rows)
      expect(r.numbers).toEqual([db().projects.filter((p) => p.department === r.label).length]);
  });

  it('most-used technologies are counted in published projects only', async () => {
    await renderApp('/admin/reports', DEMO.admin);
    await screen.findByRole('figure', { name: 'Most-used technologies' });
    const counts = new Map<string, number>();
    db()
      .projects.filter((p) => p.status === 'published')
      .forEach((p) => p.technologies.forEach((t) => counts.set(t, (counts.get(t) ?? 0) + 1)));
    const expected = [...counts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 8);
    expect(valuesOf('Most-used technologies').map((r) => [r.label, r.numbers[0]])).toEqual(
      expected,
    );
  });

  it('event results show attended and interested for each event', async () => {
    await renderApp('/admin/reports', DEMO.admin);
    await screen.findByRole('figure', { name: 'Event results' });
    const rows = valuesOf('Event results');
    expect(rows).toHaveLength(db().events.length);
    for (const r of rows) {
      const ev = db().events.find((e) => e.title === r.label)!;
      const interested = db().contactRequests.filter((c) =>
        ev.projects.some((p) => p.projectId === c.projectId),
      ).length;
      expect(r.numbers).toEqual([ev.projects.filter((p) => p.attended).length, interested]);
    }
    expect(within(chart('Event results')).getAllByText(/^Attended:/).length).toBe(
      db().events.length,
    );
  });

  it('every chart has a text summary and a table with the same numbers', async () => {
    const user = userEvent.setup();
    await renderApp('/admin/reports', DEMO.admin);
    await screen.findByRole('figure', { name: 'Projects per department' });
    const total = db().projects.length;
    expect(
      within(chart('Projects per department')).getByText(new RegExp(`^${total} projects in total`)),
    ).toBeInTheDocument();
    expect(
      within(chart('Most-used technologies')).getByText(/is used most, in \d+ published project/),
    ).toBeInTheDocument();
    expect(within(chart('Event results')).getByText(/projects? attended and/)).toBeInTheDocument();

    for (const title of ['Projects per department', 'Most-used technologies', 'Event results']) {
      const fig = within(chart(title));
      await user.click(fig.getByText('View as table'));
      const table = within(fig.getByRole('table', { name: title }));
      const bars = valuesOf(title);
      const body = table.getAllByRole('row').slice(1);
      expect(body).toHaveLength(bars.length);
      body.forEach((row, i) => {
        expect(within(row).getByRole('rowheader')).toHaveTextContent(bars[i].label);
        const cells = within(row)
          .getAllByRole('cell')
          .map((c) => Number(c.textContent));
        expect(cells).toEqual(bars[i].numbers);
      });
    }
  });

  it('has an empty state for a chart without data', async () => {
    const { router, baseElement } = await renderApp('/admin/dashboard', DEMO.admin);
    await screen.findByRole('heading', { level: 1, name: 'College dashboard' });
    db().events.splice(0);
    await act(() => router.navigate('/admin/reports'));
    expect(await screen.findByRole('heading', { name: 'No events yet' })).toBeInTheDocument();
    expect(screen.queryByRole('figure', { name: 'Event results' })).toBeNull();
    expect(await axe(baseElement)).toHaveNoViolations();
  });

  it('is closed to other roles', async () => {
    await renderApp('/admin/reports', DEMO.doctor);
    expect(
      await screen.findByRole('heading', { level: 1, name: /do not have access/i }),
    ).toBeInTheDocument();
  });
});
