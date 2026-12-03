import type {
  AuditEntry,
  CompanyStatus,
  Department,
  ID,
  Notification,
  Preferences,
  SessionUser,
  StatsSummary,
} from '@/types';
import { DEPARTMENTS } from '@/types';
import type { AdminProjectRow, CompanyRow, UserRow } from '@/types';
import { AppError } from '@/types';
import { db, DEFAULT_PREFS, nowIso, uid } from './db';
import {
  adminIds,
  forbidden,
  invalid,
  myCompany,
  nameOf,
  notFound,
  notify,
  projectById,
  requireRole,
  requireUser,
  sessionUserOf,
  teamById,
  writeAudit,
  badState,
} from './ctx';

// ---------- Notifications ----------
export function listNotifications(): Notification[] {
  const u = requireUser();
  return db()
    .notifications.filter((n) => n.userId === u.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
export function unreadCount(): number {
  return listNotifications().filter((n) => !n.read).length;
}
export function markNotificationRead(id: ID, read = true): Notification {
  const u = requireUser();
  const n =
    db().notifications.find((x) => x.id === id && x.userId === u.id) ?? notFound('Notification');
  n.read = read;
  return n;
}
export function markAllNotificationsRead(): { updated: number } {
  const u = requireUser();
  const mine = db().notifications.filter((n) => n.userId === u.id && !n.read);
  mine.forEach((n) => {
    n.read = true;
  });
  return { updated: mine.length };
}

// ---------- Profile and preferences ----------
export interface Profile {
  id: ID;
  name: string;
  email: string;
  role: SessionUser['role'];
  department?: Department;
  companyName?: string;
}
export function getProfile(): Profile {
  const u = requireUser();
  const d = db();
  const dept =
    d.students.find((s) => s.id === u.id)?.department ??
    d.doctors.find((x) => x.id === u.id)?.department;
  const cid = d.companyUsers.find((c) => c.id === u.id)?.companyId;
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role as SessionUser['role'],
    department: dept,
    companyName: d.companies.find((c) => c.id === cid)?.name,
  };
}
export function updateProfile(patch: { name?: string; department?: Department }): Profile {
  const u = requireUser();
  const d = db();
  if (patch.name !== undefined) {
    if (patch.name.trim().length < 2) invalid('Enter your full name.', { field: 'name' });
    u.name = patch.name.trim();
  }
  if (patch.department) {
    const s = d.students.find((x) => x.id === u.id) ?? d.doctors.find((x) => x.id === u.id);
    if (s) s.department = patch.department;
  }
  return getProfile();
}
export function getPreferences(): Preferences {
  const u = requireUser();
  return { ...DEFAULT_PREFS, ...db().preferences[u.id] };
}
export function updatePreferences(patch: Partial<Preferences>): Preferences {
  const u = requireUser();
  db().preferences[u.id] = { ...getPreferences(), ...patch };
  return db().preferences[u.id];
}
export function getSession(): SessionUser {
  const u = requireUser();
  return sessionUserOf(u);
}

// ---------- Company verification ----------
export function getVerification() {
  const co = myCompany();
  return { company: co, canShowInterest: co.status === 'verified' };
}
export function submitVerification(input: {
  name: string;
  workEmail: string;
  registrationNumber: string;
  website: string;
  jobFairs: string[];
}) {
  const co = myCompany();
  if (co.status === 'verified') badState('Your company is already verified.');
  (['name', 'workEmail', 'registrationNumber', 'website'] as const).forEach((k) => {
    if (!input[k].trim()) invalid('Fill in all company details.', { field: k });
  });
  Object.assign(co, {
    name: input.name.trim(),
    workEmail: input.workEmail.trim(),
    registrationNumber: input.registrationNumber.trim(),
    website: input.website.trim(),
    jobFairs: input.jobFairs,
    status: 'unverified' as CompanyStatus,
  });
  notify(adminIds(), {
    type: 'request',
    title: 'A company sent verification details',
    body: co.name,
    link: '/admin/companies',
  });
  return co;
}

// ---------- Admin ----------
export function listUsers(q: { role?: string; status?: string; q?: string } = {}): UserRow[] {
  requireRole('admin');
  const d = db();
  const text = q.q?.trim().toLowerCase();
  return d.users
    .filter(
      (u) =>
        (q.role ? u.role === q.role : true) &&
        (q.status ? u.status === q.status : true) &&
        (text ? `${u.name} ${u.email}`.toLowerCase().includes(text) : true),
    )
    .map((u) => ({
      ...u,
      department:
        d.students.find((s) => s.id === u.id)?.department ??
        d.doctors.find((x) => x.id === u.id)?.department,
      companyName: d.companies.find(
        (c) => c.id === d.companyUsers.find((x) => x.id === u.id)?.companyId,
      )?.name,
    }));
}
export function setUserStatus(id: ID, status: 'active' | 'suspended'): UserRow {
  const admin = requireRole('admin');
  const u = db().users.find((x) => x.id === id) ?? notFound('User');
  if (u.id === admin.id) forbidden('You cannot suspend your own account.');
  u.status = status;
  writeAudit(status === 'suspended' ? 'Suspended user' : 'Reactivated user', u.name);
  return listUsers({ q: u.email })[0];
}
export function inviteDoctor(input: { name: string; email: string; department: Department }) {
  requireRole('admin');
  const d = db();
  const email = input.email.trim().toLowerCase();
  if (!email.endsWith('@fci.kfs.edu.eg'))
    invalid('Use a college email address.', { field: 'email' });
  if (d.users.some((u) => u.email.toLowerCase() === email))
    throw new AppError('CONFLICT', 'An account with this email already exists.', 409, {
      field: 'email',
    });
  if (input.name.trim().length < 3) invalid('Enter the doctor’s full name.', { field: 'name' });
  const id = uid('u');
  d.users.push({
    id,
    name: input.name.trim(),
    email,
    role: 'doctor',
    status: 'invited',
    createdAt: nowIso(),
  });
  d.doctors.push({ id, department: input.department });
  writeAudit('Invited doctor', input.name.trim());
  return listUsers({ q: email })[0];
}
export function listCompanies(status?: CompanyStatus): CompanyRow[] {
  requireRole('admin');
  const d = db();
  return d.companies
    .filter((c) => (status ? c.status === status : true))
    .map((c) => ({
      ...c,
      contactName:
        d.users.find((u) => u.id === d.companyUsers.find((x) => x.companyId === c.id)?.id)?.name ??
        '',
    }));
}
export function decideCompany(id: ID, verify: boolean, reason?: string): CompanyRow {
  requireRole('admin');
  const co = db().companies.find((c) => c.id === id) ?? notFound('Company');
  if (!verify && !(reason ?? '').trim())
    invalid('Add a reason so the company can fix it.', { field: 'reason' });
  co.status = verify ? 'verified' : 'rejected';
  co.verifiedAt = verify ? nowIso() : undefined;
  notify(
    db()
      .companyUsers.filter((c) => c.companyId === id)
      .map((c) => c.id),
    {
      type: 'review',
      title: verify ? 'Your company is verified' : 'Verification was not approved',
      body: verify ? 'You can now show interest in projects.' : reason!,
      link: '/company/verification',
    },
  );
  writeAudit(verify ? 'Verified company' : 'Rejected company', co.name);
  return listCompanies().find((c) => c.id === id)!;
}
export function listAllProjects(): AdminProjectRow[] {
  requireRole('admin');
  return db().projects.map((p) => ({
    id: p.id,
    name: p.name,
    teamName: teamById(p.teamId).name,
    supervisorName: nameOf(p.supervisorId),
    department: p.department,
    status: p.status,
    privacy: p.privacy,
    field: p.field,
  }));
}
export function adminWithdrawProject(id: ID) {
  requireRole('admin');
  const p = projectById(id);
  if (!['defended', 'pending_approval', 'published', 'rejected'].includes(p.status))
    badState('Only projects after the defense can be withdrawn.');
  p.status = 'withdrawn';
  writeAudit('Withdrew project', p.name);
  return p;
}
export function listAudit(): AuditEntry[] {
  requireRole('admin');
  return [...db().audit].sort((a, b) => b.at.localeCompare(a.at));
}
export function getStats(): StatsSummary {
  requireRole('admin', 'doctor');
  const d = db();
  const byStatus = {
    in_progress: 0,
    submitted: 0,
    defended: 0,
    pending_approval: 0,
    published: 0,
    rejected: 0,
    withdrawn: 0,
  } as StatsSummary['projectsByStatus'];
  d.projects.forEach((p) => {
    byStatus[p.status] += 1;
  });
  const tech = new Map<string, number>();
  d.projects
    .filter((p) => p.status === 'published')
    .forEach((p) => p.technologies.forEach((t) => tech.set(t, (tech.get(t) ?? 0) + 1)));
  return {
    projectsByDepartment: DEPARTMENTS.map((department) => ({
      department,
      count: d.projects.filter((p) => p.department === department).length,
    })),
    topTechnologies: [...tech.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
      .slice(0, 8),
    projectsByStatus: byStatus,
    eventResults: d.events.map((e) => ({
      event: e.title,
      attended: e.projects.filter((p) => p.attended).length,
      interested: d.contactRequests.filter((c) =>
        e.projects.some((p) => p.projectId === c.projectId),
      ).length,
    })),
    counts: {
      users: d.users.length,
      pendingCompanies: d.companies.filter((c) => c.status === 'unverified').length,
      pendingContactRequests: d.contactRequests.filter((c) => c.status === 'student_accepted')
        .length,
      pendingChallenges: d.challenges.filter((c) => c.status === 'pending_review').length,
      pendingProjects: d.projects.filter((p) => p.status === 'pending_approval').length,
    },
  };
}
