import { AppError } from '@/types';
import type {
  ID,
  Membership,
  Notification,
  Project,
  PublicProject,
  Role,
  SessionUser,
  Team,
  User,
} from '@/types';
import { db, getMockSession, nowIso, uid } from './db';

export function me(): User | null {
  const id = getMockSession();
  return id ? (db().users.find((u) => u.id === id) ?? null) : null;
}
export function requireUser(): User {
  const u = me();
  if (!u) throw new AppError('UNAUTHENTICATED', 'Please log in to continue.', 401);
  return u;
}
export function requireRole(...roles: Role[]): User {
  const u = requireUser();
  if (!roles.includes(u.role)) throw new AppError('FORBIDDEN', 'Your account cannot do this.', 403);
  return u;
}
export const viewerRole = (): Role => me()?.role ?? 'visitor';

export function sessionUserOf(u: User): SessionUser {
  const d = db();
  const base: SessionUser = {
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role as SessionUser['role'],
  };
  if (u.role === 'company') {
    const cid = d.companyUsers.find((c) => c.id === u.id)?.companyId;
    const co = d.companies.find((c) => c.id === cid);
    return { ...base, companyId: cid, companyStatus: co?.status };
  }
  return base;
}
export function myCompany() {
  const u = requireRole('company');
  const d = db();
  const cid = d.companyUsers.find((c) => c.id === u.id)?.companyId;
  const co = d.companies.find((c) => c.id === cid);
  if (!co) throw new AppError('NOT_FOUND', 'Company not found.', 404);
  return co;
}

export function nameOf(userId: ID): string {
  return db().users.find((u) => u.id === userId)?.name ?? 'Unknown';
}
export function notFound(what: string): never {
  throw new AppError('NOT_FOUND', `${what} was not found.`, 404);
}
export function invalid(message: string, details?: Record<string, unknown>): never {
  throw new AppError('VALIDATION', message, 422, details);
}
export function badState(message: string): never {
  throw new AppError('INVALID_STATE', message, 409);
}
export function forbidden(message = 'Your account cannot do this.'): never {
  throw new AppError('FORBIDDEN', message, 403);
}

export function projectById(id: ID): Project {
  return db().projects.find((p) => p.id === id) ?? notFound('Project');
}
export function teamById(id: ID): Team {
  return db().teams.find((t) => t.id === id) ?? notFound('Team');
}
export function teamOfProject(p: Project): Team {
  return teamById(p.teamId);
}
export function activeMembers(teamId: ID): Membership[] {
  return db().memberships.filter((m) => m.teamId === teamId && m.state === 'active');
}
/** Projects that are finished for the purpose of the "one active project" rule. */
const TERMINAL = new Set(['published', 'withdrawn']);
export function membershipOf(
  studentId: ID,
  states: Membership['state'][] = ['active', 'pending'],
): Membership | undefined {
  const d = db();
  return d.memberships.find((m) => {
    if (m.studentId !== studentId || !states.includes(m.state)) return false;
    const t = d.teams.find((x) => x.id === m.teamId);
    const p = t && d.projects.find((x) => x.id === t.projectId);
    return !!p && !TERMINAL.has(p.status);
  });
}
export function isTeamMember(userId: ID, teamId: ID): boolean {
  return activeMembers(teamId).some((m) => m.studentId === userId);
}
export function isLeader(userId: ID, teamId: ID): boolean {
  return activeMembers(teamId).some((m) => m.studentId === userId && m.isLeader);
}
/** Throws unless the caller is the team leader (or an admin when allowAdmin). */
export function requireLeader(project: Project, allowAdmin = false): User {
  const u = requireUser();
  if (allowAdmin && u.role === 'admin') return u;
  if (u.role !== 'student' || !isLeader(u.id, project.teamId))
    forbidden('Only the team leader can do this.');
  return u;
}
export function requireTeamAccess(teamId: ID): User {
  const u = requireUser();
  if (u.role === 'admin') return u;
  if (u.role === 'student' && isTeamMember(u.id, teamId)) return u;
  if (u.role === 'doctor') {
    const t = teamById(teamId);
    if (projectById(t.projectId).supervisorId === u.id) return u;
  }
  return forbidden('You do not have access to this team.');
}
export function requireSupervisor(project: Project): User {
  const u = requireRole('doctor', 'admin');
  if (u.role === 'doctor' && project.supervisorId !== u.id)
    forbidden('Only the supervising doctor can do this.');
  return u;
}

export function notify(userIds: ID[], n: Pick<Notification, 'type' | 'title' | 'body' | 'link'>) {
  const d = db();
  [...new Set(userIds)].forEach((userId) =>
    d.notifications.unshift({ id: uid('n'), userId, read: false, createdAt: nowIso(), ...n }),
  );
}
export function teamUserIds(teamId: ID): ID[] {
  return activeMembers(teamId).map((m) => m.studentId);
}
export function adminIds(): ID[] {
  return db()
    .users.filter((u) => u.role === 'admin')
    .map((u) => u.id);
}
export function writeAudit(action: string, target: string) {
  const u = requireUser();
  db().audit.unshift({
    id: uid('au'),
    actorId: u.id,
    actorName: u.name,
    action,
    target,
    at: nowIso(),
  });
}

/** Privacy rule: who may see a published project (see PROGRESS.md decision "Privacy visibility"). */
export function canViewProject(p: Project): boolean {
  const u = me();
  const role = u?.role ?? 'visitor';
  if (role === 'admin') return true;
  if (u && role === 'student' && isTeamMember(u.id, p.teamId)) return true;
  if (u && role === 'doctor' && p.supervisorId === u.id) return true;
  if (p.status !== 'published') return false;
  switch (p.privacy) {
    case 'public':
      return true;
    case 'college_only':
      return role === 'student' || role === 'doctor';
    case 'companies_after_approval': {
      if (role === 'student' || role === 'doctor') return true;
      if (role === 'company') return myCompany().status === 'verified';
      return false;
    }
    default:
      return false;
  }
}

export function toPublic(p: Project): PublicProject {
  const { evidence, review: _review, teamId, ...rest } = p;
  const team = activeMembers(teamId).map((m) => ({
    name: nameOf(m.studentId),
    isLeader: m.isLeader,
  }));
  return {
    ...rest,
    evidence: evidence.filter((e) => e.allowed),
    supervisorName: nameOf(p.supervisorId),
    team,
    verifiedBySupervisor: p.review?.decision === 'approved',
  };
}
