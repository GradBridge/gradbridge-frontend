import userEvent from '@testing-library/user-event';
import { act, screen, waitFor, within } from '@testing-library/react';
import { configureAxe } from 'vitest-axe';
import { DEMO, renderApp, setViewport } from '@/test/renderApp';
import { db } from '@/services/mock/db';
import * as eventsMock from '@/services/mock/events';
import { ACCOUNTS, as, freshDb } from '@/services/mock/testing';
import { notificationsApi } from '@/services/api';

const axe = configureAxe({ rules: { region: { enabled: false } } });
const defense = () => db().events.find((e) => e.id === 'ev-1')!;
const fair = () => db().events.find((e) => e.id === 'ev-2')!;
const nameOf = (projectId: string) => db().projects.find((p) => p.id === projectId)!.name;
const futureDate = (days = 30) => new Date(Date.now() + days * 864e5).toISOString().slice(0, 10);

async function openEvent(user: ReturnType<typeof userEvent.setup>, title: string) {
  await user.click(await screen.findByRole('button', { name: new RegExp(title) }));
  return screen.findByRole('region', { name: title });
}

beforeEach(() => setViewport(1280));

describe('Admin · Events', () => {
  it('lists defense sessions and job fairs in two tabs, and the tab lives in the URL', async () => {
    const user = userEvent.setup();
    const { router, container } = await renderApp('/admin/events', DEMO.admin);
    expect(await screen.findByRole('heading', { level: 1, name: 'Events' })).toBeInTheDocument();
    expect(screen.getAllByRole('tab').map((t) => t.textContent)).toEqual([
      'Defense sessions',
      'Job fairs',
    ]);
    const sessions = await screen.findByRole('list', { name: 'Defense sessions' });
    expect(within(sessions).getAllByRole('button')).toHaveLength(
      db().events.filter((e) => e.type === 'defense').length,
    );
    expect(await axe(container)).toHaveNoViolations();

    await user.click(screen.getByRole('tab', { name: 'Job fairs' }));
    await waitFor(() => expect(router.state.location.search).toBe('?tab=job-fairs'));
    const fairs = await screen.findByRole('list', { name: 'Job fairs' });
    expect(within(fairs).getAllByRole('button')).toHaveLength(
      db().events.filter((e) => e.type === 'job_fair').length,
    );
  });

  it('a defense event lists its projects with an accessible QR code and the preview link', async () => {
    const user = userEvent.setup();
    const { baseElement } = await renderApp('/admin/events', DEMO.admin);
    const panel = within(await openEvent(user, defense().title));
    const list = panel.getByRole('list', { name: 'Projects and QR codes' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(defense().projects.length);

    for (const ep of defense().projects) {
      const name = nameOf(ep.projectId);
      const item = within(list)
        .getByRole('img', { name: `QR code for ${name}` })
        .closest('li')!;
      const row = within(item as HTMLElement);
      expect(row.getByText(new RegExp(`/company/preview/${ep.qrToken}$`))).toBeInTheDocument();
      const download = row.getByRole('link', { name: `Download QR code for ${name}` });
      expect(download).toHaveAttribute('download', `qr-${ep.qrToken}.svg`);
      const href = download.getAttribute('href')!;
      expect(href).toMatch(/^data:image\/svg\+xml/);
      const svg = decodeURIComponent(href.split(',')[1]);
      expect(svg).toContain('<svg');
      expect(svg).toContain('viewBox');
    }
    expect(await axe(baseElement)).toHaveNoViolations();
  });

  it('copies the link and prints the QR codes', async () => {
    const user = userEvent.setup();
    const print = vi.spyOn(window, 'print').mockImplementation(() => {});
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    await renderApp('/admin/events', DEMO.admin);
    const panel = within(await openEvent(user, defense().title));
    await user.click(panel.getByRole('button', { name: 'Print QR codes' }));
    expect(print).toHaveBeenCalledTimes(1);
    const ep = defense().projects[0];
    await user.click(
      panel.getByRole('button', { name: `Copy preview link for ${nameOf(ep.projectId)}` }),
    );
    await waitFor(() => expect(writeText).toHaveBeenCalled());
    expect(writeText.mock.calls[0][0]).toMatch(new RegExp(`/company/preview/${ep.qrToken}$`));
    print.mockRestore();
  });

  it('records attendance', async () => {
    const user = userEvent.setup();
    await renderApp('/admin/events', DEMO.admin);
    const panel = within(await openEvent(user, defense().title));
    const target = defense().projects.find((p) => !p.attended)!;
    const box = panel.getByRole('checkbox', { name: `Attended ${nameOf(target.projectId)}` });
    expect(box).not.toBeChecked();
    await user.click(box);
    await waitFor(() => expect(box).toBeChecked());
    expect(defense().projects.find((p) => p.projectId === target.projectId)!.attended).toBe(true);
    await user.click(box);
    await waitFor(() => expect(box).not.toBeChecked());
  });

  it('the "open to companies" and "live" switches save', async () => {
    const user = userEvent.setup();
    await renderApp('/admin/events', DEMO.admin);
    const panel = within(await openEvent(user, defense().title));
    const open = panel.getByRole('switch', { name: 'Open to companies' });
    expect(open).toBeChecked();
    await user.click(open);
    expect(
      await screen.findByText('This event is no longer open to companies.'),
    ).toBeInTheDocument();
    expect(defense().openToCompanies).toBe(false);
    await user.click(open);
    await waitFor(() => expect(defense().openToCompanies).toBe(true));
    await user.click(panel.getByRole('switch', { name: 'Session is live' }));
    await waitFor(() => expect(defense().active).toBe(false));
    expect(db().audit[0]).toMatchObject({ action: 'Updated event', target: defense().title });
  });

  it('a job fair shows who booked each slot', async () => {
    const user = userEvent.setup();
    await renderApp('/admin/events?tab=job-fairs', DEMO.admin);
    const panel = within(await openEvent(user, fair().title));
    const slots = within(panel.getByRole('table', { name: 'Time slots' }));
    expect(slots.getAllByRole('row').length - 1).toBe(fair().slots.length);
    const booked = fair().slots.find((s) => s.companyId)!;
    const company = db().companies.find((c) => c.id === booked.companyId)!;
    const row = slots.getByRole('rowheader', { name: booked.time }).closest('tr') as HTMLElement;
    expect(within(row).getByText(company.name)).toBeInTheDocument();
    expect(slots.getAllByText('Free').length).toBe(fair().slots.filter((s) => !s.companyId).length);
    // QR codes are there too, but attendance is a defense thing
    expect(panel.getAllByRole('img', { name: /^QR code for/ })).toHaveLength(
      fair().projects.length,
    );
    expect(panel.queryByRole('checkbox', { name: /^Attended/ })).toBeNull();
  });

  it('adds a project that is waiting for a defense', async () => {
    const user = userEvent.setup();
    await renderApp('/admin/events', DEMO.admin);
    const panel = within(await openEvent(user, defense().title));
    const inEvent = new Set(defense().projects.map((p) => p.projectId));
    const candidate = db().projects.find(
      (p) => !inEvent.has(p.id) && (p.status === 'in_progress' || p.status === 'submitted'),
    )!;
    await user.selectOptions(panel.getByLabelText('Add a project'), candidate.id);
    await user.click(panel.getByRole('button', { name: 'Add project' }));
    await waitFor(() =>
      expect(panel.getByRole('img', { name: `QR code for ${candidate.name}` })).toBeInTheDocument(),
    );
    const added = defense().projects.find((p) => p.projectId === candidate.id)!;
    expect(added.qrToken).toMatch(/^qr-/);
  });

  it('creates a defense session with participants and opens it', async () => {
    const user = userEvent.setup();
    const { router, baseElement } = await renderApp('/admin/events', DEMO.admin);
    await user.click(await screen.findByRole('button', { name: 'New event' }));
    const sheet = within(await screen.findByRole('dialog', { name: 'New event' }));
    expect(await axe(baseElement)).toHaveNoViolations();

    await user.click(sheet.getByRole('button', { name: 'Create event' }));
    expect(sheet.getByText('Give the event a title.')).toBeInTheDocument();
    expect(sheet.getByText('Choose a date.')).toBeInTheDocument();
    expect(sheet.getByText('Say where it takes place.')).toBeInTheDocument();

    await user.type(sheet.getByLabelText(/^Title/), 'Defense Week · Session B');
    await user.type(sheet.getByLabelText(/^Date/), futureDate());
    await user.type(sheet.getByLabelText(/^Location/), 'Lab 3');
    const inEvent = new Set(defense().projects.map((p) => p.projectId));
    const candidate = db().projects.find(
      (p) => !inEvent.has(p.id) && (p.status === 'in_progress' || p.status === 'submitted'),
    )!;
    await user.click(sheet.getByRole('checkbox', { name: new RegExp(candidate.name) }));
    await user.click(sheet.getByRole('button', { name: 'Create event' }));

    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'New event' })).toBeNull());
    const created = db().events.find((e) => e.title === 'Defense Week · Session B')!;
    expect(created).toMatchObject({ type: 'defense', location: 'Lab 3', openToCompanies: false });
    expect(created.projects.map((p) => p.projectId)).toEqual([candidate.id]);
    expect(db().audit.some((a) => a.action === 'Created event' && a.target === created.title)).toBe(
      true,
    );
    expect(router.state.location.search).toBe(`?event=${created.id}`);
    expect(await screen.findByRole('region', { name: created.title })).toBeInTheDocument();
  });

  it('a job fair needs time slots, and saves them', async () => {
    const user = userEvent.setup();
    const { router } = await renderApp('/admin/events', DEMO.admin);
    await user.click(await screen.findByRole('button', { name: 'New event' }));
    const sheet = within(await screen.findByRole('dialog', { name: 'New event' }));
    await user.click(sheet.getByRole('radio', { name: /Job fair/ }));
    await user.type(sheet.getByLabelText(/^Title/), 'Autumn Career Fair');
    await user.type(sheet.getByLabelText(/^Date/), futureDate(60));
    await user.type(sheet.getByLabelText(/^Location/), 'Atrium');
    expect(sheet.getByRole('switch', { name: 'Open to companies' })).toBeChecked();

    await user.click(sheet.getByRole('button', { name: 'Create event' }));
    expect(
      sheet.getByText('Add at least one time slot so companies can book.'),
    ).toBeInTheDocument();

    for (const time of ['10:00', '09:30']) {
      await user.clear(sheet.getByLabelText('Slot time'));
      await user.type(sheet.getByLabelText('Slot time'), time);
      await user.click(sheet.getByRole('button', { name: 'Add time slot' }));
    }
    const added = sheet.getByRole('list', { name: 'Time slots added' });
    expect(
      within(added)
        .getAllByRole('listitem')
        .map((li) => li.textContent),
    ).toEqual(['09:30', '10:00']);
    await user.click(sheet.getByRole('button', { name: 'Remove slot 10:00' }));
    await user.click(sheet.getByRole('button', { name: 'Create event' }));

    await waitFor(() => expect(router.state.location.search).toContain('tab=job-fairs'));
    const created = db().events.find((e) => e.title === 'Autumn Career Fair')!;
    expect(created.type).toBe('job_fair');
    expect(created.slots.map((s) => s.time)).toEqual(['09:30']);
    expect(created.openToCompanies).toBe(true);
    const panel = within(await screen.findByRole('region', { name: 'Autumn Career Fair' }));
    expect(panel.getByRole('rowheader', { name: '09:30' })).toBeInTheDocument();
  });

  it('shows an empty state with a New event action when there are no events of a kind', async () => {
    const { router, baseElement } = await renderApp('/admin/dashboard', DEMO.admin);
    await screen.findByRole('heading', { level: 1, name: 'College dashboard' });
    db().events.splice(0);
    await act(() => router.navigate('/admin/events'));
    expect(
      await screen.findByRole('heading', { name: 'No defense sessions yet' }),
    ).toBeInTheDocument();
    expect(await axe(baseElement)).toHaveNoViolations();
  });

  it('on a phone the list and the event take turns, with a Back button', async () => {
    setViewport(390);
    const user = userEvent.setup();
    await renderApp('/admin/events', DEMO.admin);
    await openEvent(user, defense().title);
    expect(screen.queryByRole('list', { name: 'Defense sessions' })).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Back to events' }));
    expect(await screen.findByRole('list', { name: 'Defense sessions' })).toBeInTheDocument();
  });

  it('is closed to other roles', async () => {
    await renderApp('/admin/events', DEMO.doctor);
    expect(
      await screen.findByRole('heading', { level: 1, name: /do not have access/i }),
    ).toBeInTheDocument();
  });
});

const NOTE = 'A new event is open to companies';
const eventNotes = () => db().notifications.filter((n) => n.title === NOTE);
const staffOf = (status: 'verified' | 'unverified' | 'rejected') =>
  db()
    .companyUsers.filter((u) => db().companies.find((c) => c.id === u.companyId)?.status === status)
    .map((u) => u.id);
const newEvent = (open: boolean, type: 'defense' | 'job_fair' = 'job_fair') =>
  eventsMock.createEvent({
    type,
    title: `Test ${type} ${open ? 'open' : 'closed'}`,
    date: new Date(Date.now() + 30 * 864e5).toISOString(),
    location: 'Hall 1',
    openToCompanies: open,
    slotTimes: type === 'job_fair' ? ['10:00'] : undefined,
  });

describe('Admin · Events · notifying companies', () => {
  beforeEach(() => {
    freshDb();
    as(ACCOUNTS.admin);
  });

  it('the seed has users in verified, unverified and rejected companies (so the tests below mean something)', () => {
    for (const status of ['verified', 'unverified', 'rejected'] as const)
      expect(staffOf(status).length).toBeGreaterThan(0);
    expect(eventNotes()).toHaveLength(0);
  });

  it('creating an event that is open to companies notifies every user of every verified company, once each', () => {
    const ev = newEvent(true);
    const notes = eventNotes();
    const expected = staffOf('verified');
    expect(notes.map((n) => n.userId).sort()).toEqual([...expected].sort());
    for (const n of notes) {
      expect(n).toMatchObject({
        type: 'event',
        title: NOTE,
        link: '/company/job-fairs',
        read: false,
      });
      expect(n.body).toContain(ev.title);
    }
  });

  it('unverified and rejected companies, students, doctors and admins are not notified', () => {
    newEvent(true);
    const notified = new Set(eventNotes().map((n) => n.userId));
    for (const id of [...staffOf('unverified'), ...staffOf('rejected')])
      expect(notified.has(id)).toBe(false);
    const verified = new Set(staffOf('verified'));
    for (const id of notified) expect(verified.has(id)).toBe(true);
  });

  it('creating an event that is closed to companies notifies nobody', () => {
    newEvent(false);
    newEvent(false, 'defense');
    expect(eventNotes()).toHaveLength(0);
  });

  it('enabling "open to companies" on an existing event notifies the verified companies', () => {
    const ev = newEvent(false);
    expect(eventNotes()).toHaveLength(0);
    eventsMock.updateEvent(ev.id, { openToCompanies: true });
    expect(
      eventNotes()
        .map((n) => n.userId)
        .sort(),
    ).toEqual([...staffOf('verified')].sort());
    expect(eventNotes().every((n) => n.body.includes(ev.title))).toBe(true);
    for (const id of [...staffOf('unverified'), ...staffOf('rejected')])
      expect(eventNotes().some((n) => n.userId === id)).toBe(false);
  });

  it('saving an event that is already open does not notify again', () => {
    const ev = newEvent(true);
    const first = eventNotes().length;
    expect(first).toBe(staffOf('verified').length);
    eventsMock.updateEvent(ev.id, { openToCompanies: true });
    eventsMock.updateEvent(ev.id, { active: true });
    eventsMock.updateEvent(ev.id, { title: 'Renamed fair' });
    expect(eventNotes()).toHaveLength(first);
  });

  it('closing an event does not notify, and an event closed from the start stays silent when edited', () => {
    const open = newEvent(true);
    const before = eventNotes().length;
    eventsMock.updateEvent(open.id, { openToCompanies: false });
    expect(eventNotes()).toHaveLength(before);
    const closed = newEvent(false, 'defense');
    eventsMock.updateEvent(closed.id, { active: true });
    eventsMock.updateEvent(closed.id, { title: 'Renamed session' });
    expect(eventNotes()).toHaveLength(before);
  });

  it('defense sessions and job fairs get their own wording', () => {
    const fairEv = newEvent(true, 'job_fair');
    const sessionEv = newEvent(true, 'defense');
    const bodies = eventNotes().map((n) => n.body);
    expect(bodies.some((b) => b === `${fairEv.title}. Choose a time slot.`)).toBe(true);
    expect(bodies.some((b) => b.startsWith(`${sessionEv.title}.`) && b.includes('QR codes'))).toBe(
      true,
    );
  });

  it('existing behavior is preserved: the event is saved, audited and returned as before', () => {
    const auditBefore = db().audit.length;
    const ev = newEvent(true);
    expect(db().events.find((e) => e.id === ev.id)).toBe(ev);
    expect(ev).toMatchObject({ type: 'job_fair', location: 'Hall 1', openToCompanies: true });
    expect(ev.slots.map((x) => x.time)).toEqual(['10:00']);
    eventsMock.updateEvent(ev.id, { active: true });
    expect(db().audit).toHaveLength(auditBefore + 2);
    expect(db().audit[1]).toMatchObject({ action: 'Created event', target: ev.title });
    expect(db().audit[0]).toMatchObject({ action: 'Updated event', target: ev.title });
  });

  it('a verified company sees the notification in its own list; an unverified company does not', async () => {
    newEvent(true);
    as(ACCOUNTS.nile);
    expect((await notificationsApi.listNotifications()).some((n) => n.title === NOTE)).toBe(true);
    as(ACCOUNTS.newco);
    expect((await notificationsApi.listNotifications()).some((n) => n.title === NOTE)).toBe(false);
    as(ACCOUNTS.admin);
  });

  it('turning the switch on the Events page on notifies the verified companies; turning it off does not', async () => {
    const user = userEvent.setup();
    await renderApp('/admin/events', DEMO.admin);
    const panel = within(await openEvent(user, defense().title));
    const open = panel.getByRole('switch', { name: 'Open to companies' });
    expect(open).toBeChecked();
    await user.click(open); // off
    await waitFor(() => expect(defense().openToCompanies).toBe(false));
    expect(eventNotes()).toHaveLength(0);
    await user.click(open); // on again
    await waitFor(() => expect(defense().openToCompanies).toBe(true));
    expect(
      eventNotes()
        .map((n) => n.userId)
        .sort(),
    ).toEqual([...staffOf('verified')].sort());
  });

  it('creating an open job fair in the New event sheet notifies the verified companies', async () => {
    const user = userEvent.setup();
    await renderApp('/admin/events', DEMO.admin);
    await user.click(await screen.findByRole('button', { name: 'New event' }));
    const sheet = within(await screen.findByRole('dialog', { name: 'New event' }));
    await user.click(sheet.getByRole('radio', { name: /Job fair/ }));
    await user.type(sheet.getByLabelText(/^Title/), 'Spring Career Fair');
    await user.type(sheet.getByLabelText(/^Date/), futureDate(45));
    await user.type(sheet.getByLabelText(/^Location/), 'Atrium');
    await user.type(sheet.getByLabelText('Slot time'), '11:00');
    await user.click(sheet.getByRole('button', { name: 'Add time slot' }));
    await user.click(sheet.getByRole('button', { name: 'Create event' }));
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'New event' })).toBeNull());
    expect(
      eventNotes()
        .map((n) => n.userId)
        .sort(),
    ).toEqual([...staffOf('verified')].sort());
    expect(eventNotes().every((n) => n.body.includes('Spring Career Fair'))).toBe(true);
  });
});
