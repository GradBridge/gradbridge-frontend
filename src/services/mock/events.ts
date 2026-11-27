import { AppError } from '@/types';
import type { AppEvent, ID, QrPreview } from '@/types';
import { db, uid } from './db';
import {
  badState,
  forbidden,
  invalid,
  myCompany,
  nameOf,
  notFound,
  notify,
  projectById,
  requireRole,
  requireSupervisor,
  requireUser,
  teamById,
  writeAudit,
} from './ctx';

export function listEvents(): AppEvent[] {
  const u = requireUser();
  const all = db().events;
  const list = u.role === 'company' ? all.filter((e) => e.openToCompanies) : all;
  return [...list].sort((a, b) => a.date.localeCompare(b.date));
}
export function getEvent(id: ID): AppEvent {
  return listEvents().find((e) => e.id === id) ?? notFound('Event');
}
export interface EventInput {
  type: AppEvent['type'];
  title: string;
  date: string;
  location: string;
  openToCompanies: boolean;
  slotTimes?: string[];
}
/** Users of verified companies: the only people who hear about events that are open to companies. */
function verifiedCompanyUserIds(): ID[] {
  const d = db();
  const verified = new Set(d.companies.filter((c) => c.status === 'verified').map((c) => c.id));
  return d.companyUsers.filter((u) => verified.has(u.companyId)).map((u) => u.id);
}
function notifyCompaniesOfEvent(ev: AppEvent) {
  notify(verifiedCompanyUserIds(), {
    type: 'event',
    title: 'A new event is open to companies',
    body:
      ev.type === 'job_fair'
        ? `${ev.title}. Choose a time slot.`
        : `${ev.title}. You can preview projects from their QR codes.`,
    link: '/company/job-fairs',
  });
}

export function createEvent(input: EventInput): AppEvent {
  requireRole('admin');
  if (input.title.trim().length < 3) invalid('Give the event a title.', { field: 'title' });
  if (!input.date) invalid('Choose a date.', { field: 'date' });
  const ev: AppEvent = {
    id: uid('ev'),
    type: input.type,
    title: input.title.trim(),
    date: input.date,
    location: input.location.trim(),
    openToCompanies: input.openToCompanies,
    active: false,
    slots: (input.slotTimes ?? []).map((time) => ({ id: uid('sl'), time, companyId: null })),
    projects: [],
  };
  db().events.push(ev);
  writeAudit('Created event', ev.title);
  if (ev.openToCompanies) notifyCompaniesOfEvent(ev);
  return ev;
}
export function updateEvent(
  id: ID,
  patch: Partial<Pick<AppEvent, 'title' | 'date' | 'location' | 'openToCompanies' | 'active'>>,
): AppEvent {
  requireRole('admin');
  const ev = db().events.find((e) => e.id === id) ?? notFound('Event');
  const wasOpen = ev.openToCompanies;
  Object.assign(ev, patch);
  writeAudit('Updated event', ev.title);
  // Only the change from closed to open is news; saving an already-open event again says nothing new.
  if (!wasOpen && ev.openToCompanies) notifyCompaniesOfEvent(ev);
  return ev;
}
export function addProjectToEvent(eventId: ID, projectId: ID): AppEvent {
  requireRole('admin');
  const ev = db().events.find((e) => e.id === eventId) ?? notFound('Event');
  projectById(projectId);
  if (ev.projects.some((p) => p.projectId === projectId))
    throw new AppError('CONFLICT', 'This project is already in the event.', 409);
  ev.projects.push({ projectId, qrToken: `qr-${uid('t')}`, attended: false });
  return ev;
}
export function markAttendance(eventId: ID, projectId: ID, attended: boolean): AppEvent {
  const ev = db().events.find((e) => e.id === eventId) ?? notFound('Event');
  requireSupervisor(projectById(projectId));
  const ep = ev.projects.find((p) => p.projectId === projectId) ?? notFound('Project in event');
  ep.attended = attended;
  return ev;
}
export function reserveSlot(eventId: ID, slotId: ID): AppEvent {
  const co = myCompany();
  if (co.status !== 'verified')
    throw new AppError('FORBIDDEN', 'Your company must be verified to reserve a slot.', 403);
  const ev = db().events.find((e) => e.id === eventId && e.openToCompanies) ?? notFound('Event');
  const s = ev.slots.find((x) => x.id === slotId) ?? notFound('Slot');
  if (s.companyId && s.companyId !== co.id)
    throw new AppError('CONFLICT', 'This slot was just taken. Choose another time.', 409);
  if (ev.slots.some((x) => x.companyId === co.id))
    badState('Your company already has a slot. Release it first to choose another.');
  s.companyId = co.id;
  return ev;
}
export function releaseSlot(eventId: ID, slotId: ID): AppEvent {
  const co = myCompany();
  const ev = db().events.find((e) => e.id === eventId) ?? notFound('Event');
  const s = ev.slots.find((x) => x.id === slotId) ?? notFound('Slot');
  if (s.companyId !== co.id) forbidden();
  s.companyId = null;
  return ev;
}

/** QR preview: limited public-safe info only. No code, report or any student contact details. */
export function getQrPreview(token: string): QrPreview {
  const co = myCompany();
  void co;
  const d = db();
  for (const ev of d.events) {
    const ep = ev.projects.find((p) => p.qrToken === token);
    if (!ep) continue;
    const p = projectById(ep.projectId);
    return {
      token,
      eventTitle: ev.title,
      sessionActive: ev.active,
      projectId: p.id,
      title: p.name,
      problem: p.problem,
      teamName: teamById(p.teamId).name,
      doctorName: nameOf(p.supervisorId),
    };
  }
  return notFound('QR code');
}
