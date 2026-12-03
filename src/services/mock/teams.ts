import { AppError } from '@/types';
import type { Field, ID, Project, Team, TeamDetail, Workspace, Department } from '@/types';
import { ACADEMIC_YEAR } from '@/utils/constants';
import { db, daysFrom, nowIso, uid } from './db';
import {
  activeMembers,
  forbidden,
  invalid,
  isLeader,
  membershipOf,
  nameOf,
  notFound,
  notify,
  projectById,
  requireLeader,
  requireRole,
  requireTeamAccess,
  requireUser,
  teamById,
  teamUserIds,
  badState,
} from './ctx';

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function makeCode(): string {
  let c = '';
  for (let i = 0; i < 6; i++) c += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  return db().teams.some((t) => t.joinCode.code === c) ? makeCode() : c;
}

export function teamDetail(teamId: ID): TeamDetail {
  const d = db();
  const t = teamById(teamId);
  const p = projectById(t.projectId);
  const members = d.memberships
    .filter((m) => m.teamId === teamId && (m.state === 'active' || m.state === 'pending'))
    .map((m) => ({
      ...m,
      name: nameOf(m.studentId),
      email: d.users.find((u) => u.id === m.studentId)?.email ?? '',
    }));
  return {
    ...t,
    members,
    projectName: p.name,
    supervisorId: p.supervisorId,
    supervisorName: nameOf(p.supervisorId),
  };
}

export function getTeam(teamId: ID): TeamDetail {
  requireTeamAccess(teamId);
  return teamDetail(teamId);
}

export function getMyWorkspace(): Workspace {
  const u = requireRole('student');
  const active = membershipOf(u.id, ['active']);
  if (active) {
    const team = teamById(active.teamId);
    return {
      membership: 'active',
      isLeader: active.isLeader,
      team: teamDetail(team.id),
      project: projectById(team.projectId),
    };
  }
  const pending = membershipOf(u.id, ['pending']);
  if (pending)
    return {
      membership: 'pending',
      isLeader: false,
      team: null,
      project: null,
      pendingTeamName: teamById(pending.teamId).name,
    };
  return { membership: 'none', isLeader: false, team: null, project: null };
}

export interface CreateProjectInput {
  name: string;
  field: Field;
  supervisorId: ID;
  description?: string;
  department?: Department;
}

/** Creates the project, its team (the caller becomes leader) and a pending supervision request. */
export function createProject(input: CreateProjectInput): { project: Project; team: TeamDetail } {
  const u = requireRole('student');
  const d = db();
  if (membershipOf(u.id))
    throw new AppError(
      'ALREADY_IN_PROJECT',
      'You already have an active project. A student can only be in one.',
      409,
    );
  if (input.name.trim().length < 3)
    invalid('Project name must be at least 3 characters.', { field: 'name' });
  const doctor = d.doctors.find((x) => x.id === input.supervisorId);
  if (!doctor || d.users.find((x) => x.id === doctor.id)?.status !== 'active')
    invalid('Choose an available supervisor.', { field: 'supervisorId' });
  const teamNo = d.teams.length + 1;
  const projectId = uid('p');
  const teamId = uid('team');
  const dept =
    input.department ?? d.students.find((s) => s.id === u.id)?.department ?? 'Computer Science';
  const project: Project = {
    id: projectId,
    name: input.name.trim(),
    field: input.field,
    readiness: 'idea',
    status: 'in_progress',
    privacy: 'private',
    department: dept,
    description: input.description?.trim(),
    problem: '',
    solution: '',
    results: [],
    technologies: [],
    supervisorId: input.supervisorId,
    teamId,
    evidence: [],
    academicYear: ACADEMIC_YEAR,
    createdAt: nowIso(),
  };
  d.projects.push(project);
  d.teams.push({
    id: teamId,
    name: `Team ${String(teamNo).padStart(2, '0')}`,
    projectId,
    joinCode: { code: makeCode(), expiresAt: daysFrom(7), disabled: false, maxSize: 5 },
    startDate: nowIso(),
    endDate: daysFrom(120),
  });
  d.memberships.push({
    id: uid('m'),
    teamId,
    studentId: u.id,
    state: 'active',
    isLeader: true,
    joinedAt: nowIso(),
  });
  d.supervision.push({
    id: uid('sr'),
    projectId,
    teamId,
    doctorId: input.supervisorId,
    status: 'pending',
    createdAt: nowIso(),
  });
  notify([input.supervisorId], {
    type: 'request',
    title: 'New supervision request',
    body: `${project.name} (${u.name})`,
    link: '/doctor/requests',
  });
  return { project, team: teamDetail(teamId) };
}

/** Join-code rules: exists, not disabled, not expired, team not full, student has no other project. */
export function joinTeam(rawCode: string): { teamName: string } {
  const u = requireRole('student');
  const d = db();
  const code = rawCode.trim().toUpperCase();
  if (!code) invalid('Enter the team code.', { field: 'code' });
  const team = d.teams.find((t) => t.joinCode.code === code);
  if (!team)
    throw new AppError(
      'CODE_NOT_FOUND',
      'We could not find a team with this code. Check it with your team leader.',
      404,
    );
  if (team.joinCode.disabled)
    throw new AppError(
      'CODE_DISABLED',
      'This code was turned off by the team leader. Ask for a new one.',
      409,
    );
  if (new Date(team.joinCode.expiresAt).getTime() < Date.now())
    throw new AppError(
      'CODE_EXPIRED',
      'This code has expired. Ask the team leader for a new one.',
      409,
    );
  const existing = membershipOf(u.id);
  if (existing) {
    throw existing.state === 'pending'
      ? new AppError(
          'ALREADY_REQUESTED',
          'You already asked to join a team. Wait for the leader to answer.',
          409,
        )
      : new AppError(
          'ALREADY_IN_PROJECT',
          'You already have an active project. A student can only be in one.',
          409,
        );
  }
  if (activeMembers(team.id).length >= team.joinCode.maxSize)
    throw new AppError('TEAM_FULL', `This team is full (${team.joinCode.maxSize} members).`, 409);
  d.memberships.push({
    id: uid('m'),
    teamId: team.id,
    studentId: u.id,
    state: 'pending',
    isLeader: false,
    joinedAt: nowIso(),
  });
  const leader = activeMembers(team.id).find((m) => m.isLeader);
  if (leader)
    notify([leader.studentId], {
      type: 'team',
      title: 'New join request',
      body: `${u.name} wants to join ${team.name}.`,
      link: '/student/team',
    });
  return { teamName: team.name };
}

function membershipById(id: ID) {
  return db().memberships.find((m) => m.id === id) ?? notFound('Membership');
}

export function decideJoinRequest(membershipId: ID, accept: boolean): TeamDetail {
  const m = membershipById(membershipId);
  const team = teamById(m.teamId);
  requireLeader(projectById(team.projectId));
  if (m.state !== 'pending') badState('This request was already answered.');
  if (accept) {
    if (activeMembers(team.id).length >= team.joinCode.maxSize)
      throw new AppError('TEAM_FULL', 'The team is full.', 409);
    m.state = 'active';
  } else m.state = 'rejected';
  m.joinedAt = nowIso();
  notify([m.studentId], {
    type: 'team',
    title: accept ? `You joined ${team.name}` : 'Join request declined',
    body: accept ? 'Open the team workspace.' : `The leader of ${team.name} declined your request.`,
    link: accept ? '/student/overview' : '/student/projects/join',
  });
  return teamDetail(team.id);
}

export function removeMember(membershipId: ID): TeamDetail {
  const m = membershipById(membershipId);
  const team = teamById(m.teamId);
  requireLeader(projectById(team.projectId));
  if (m.isLeader) forbidden('Make someone else the leader before removing this member.');
  if (m.state !== 'active') badState('This member is not active.');
  m.state = 'removed';
  db()
    .tasks.filter(
      (t) => t.teamId === team.id && t.assigneeId === m.studentId && t.status !== 'done',
    )
    .forEach((t) => {
      t.assigneeId = null;
    });
  notify([m.studentId], {
    type: 'team',
    title: `You were removed from ${team.name}`,
    body: 'Your open tasks were unassigned.',
    link: '/student/projects/join',
  });
  return teamDetail(team.id);
}

export function makeLeader(membershipId: ID): TeamDetail {
  const m = membershipById(membershipId);
  const team = teamById(m.teamId);
  const u = requireLeader(projectById(team.projectId));
  if (m.state !== 'active') badState('Only active members can lead.');
  activeMembers(team.id).forEach((x) => {
    x.isLeader = x.id === m.id;
  });
  notify([m.studentId], {
    type: 'team',
    title: 'You are now the team leader',
    body: `${u.name} made you leader of ${team.name}.`,
    link: '/student/team',
  });
  return teamDetail(team.id);
}

export function renewJoinCode(teamId: ID): Team['joinCode'] {
  const team = teamById(teamId);
  requireLeader(projectById(team.projectId));
  team.joinCode = { ...team.joinCode, code: makeCode(), expiresAt: daysFrom(7), disabled: false };
  return team.joinCode;
}
export function setJoinCodeDisabled(teamId: ID, disabled: boolean): Team['joinCode'] {
  const team = teamById(teamId);
  requireLeader(projectById(team.projectId));
  team.joinCode.disabled = disabled;
  return team.joinCode;
}

export function leaveTeam(): void {
  const u = requireRole('student');
  const m = membershipOf(u.id);
  if (!m) badState('You are not in a team.');
  if (m.isLeader && activeMembers(m.teamId).length > 1)
    forbidden('Make someone else the leader before you leave.');
  m.state = 'removed';
}

export function listAvailableSupervisors() {
  const d = db();
  return d.doctors
    .map((x) => ({ x, u: d.users.find((u) => u.id === x.id)! }))
    .filter(({ u }) => u.status === 'active')
    .map(({ x, u }) => ({ id: u.id, name: u.name, department: x.department }));
}
export { isLeader, teamUserIds, requireUser };
