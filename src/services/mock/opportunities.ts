import { AppError } from '@/types';
import type { Challenge, ContactRequest, ContactRequestView, ID, Proposal } from '@/types';
import { db, nowIso, uid } from './db';
import {
  adminIds,
  badState,
  canViewProject,
  forbidden,
  invalid,
  isLeader,
  myCompany,
  notFound,
  notify,
  projectById,
  requireRole,
  requireUser,
  teamById,
  teamUserIds,
  writeAudit,
} from './ctx';

function view(r: ContactRequest): ContactRequestView {
  const d = db();
  const p = projectById(r.projectId);
  const co = d.companies.find((c) => c.id === r.companyId)!;
  return {
    ...r,
    projectName: p.name,
    companyName: co.name,
    companyVerified: co.status === 'verified',
    teamName: teamById(p.teamId).name,
  };
}

/** Company: own requests. Student: requests on their project. Admin: all. */
export function listContactRequests(): ContactRequestView[] {
  const u = requireUser();
  const d = db();
  let list = d.contactRequests;
  if (u.role === 'company') list = list.filter((r) => r.companyId === myCompany().id);
  else if (u.role === 'student')
    list = list.filter(
      (r) =>
        isLeader(u.id, projectById(r.projectId).teamId) ||
        d.memberships.some(
          (m) =>
            m.studentId === u.id &&
            m.state === 'active' &&
            m.teamId === projectById(r.projectId).teamId,
        ),
    );
  else if (u.role !== 'admin') forbidden();
  return list.map(view).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function createContactRequest(projectId: ID, message: string): ContactRequestView {
  const co = myCompany();
  if (co.status !== 'verified')
    throw new AppError(
      'FORBIDDEN',
      'Your company must be verified before you can show interest.',
      403,
    );
  const p = projectById(projectId);
  if (p.status !== 'published' || !canViewProject(p)) forbidden('This project is not available.');
  const d = db();
  if (
    d.contactRequests.some(
      (r) =>
        r.companyId === co.id &&
        r.projectId === projectId &&
        ['pending', 'student_accepted', 'approved'].includes(r.status),
    )
  )
    throw new AppError('ALREADY_REQUESTED', 'You already showed interest in this project.', 409);
  const r: ContactRequest = {
    id: uid('cr'),
    companyId: co.id,
    projectId,
    message: message.trim(),
    status: 'pending',
    createdAt: nowIso(),
  };
  d.contactRequests.unshift(r);
  notify(teamUserIds(p.teamId), {
    type: 'request',
    title: 'A company is interested in your project',
    body: `${co.name} → ${p.name}`,
    link: '/student/opportunities/interest',
  });
  return view(r);
}

/** Step 1: the student team answers. Companies never see student contact details; the college relays. */
export function respondContactRequest(id: ID, accept: boolean): ContactRequestView {
  const u = requireRole('student');
  const r = db().contactRequests.find((x) => x.id === id) ?? notFound('Request');
  const p = projectById(r.projectId);
  if (!isLeader(u.id, p.teamId)) forbidden('Only the team leader can answer.');
  if (r.status !== 'pending') badState('This request was already answered.');
  r.status = accept ? 'student_accepted' : 'student_declined';
  r.studentRespondedAt = nowIso();
  if (accept)
    notify(adminIds(), {
      type: 'request',
      title: 'A team accepted a company request',
      body: `${view(r).companyName} → ${p.name}`,
      link: '/admin/requests',
    });
  return view(r);
}

/** Step 2: the admin approves or declines a request the student accepted. */
export function decideContactRequest(id: ID, approve: boolean): ContactRequestView {
  requireRole('admin');
  const r = db().contactRequests.find((x) => x.id === id) ?? notFound('Request');
  if (r.status !== 'student_accepted')
    badState('Only requests accepted by the team can be approved.');
  r.status = approve ? 'approved' : 'declined';
  r.decidedAt = nowIso();
  const v = view(r);
  const co = db()
    .companyUsers.filter((c) => c.companyId === r.companyId)
    .map((c) => c.id);
  notify(co, {
    type: 'request',
    title: approve ? 'The college approved your request' : 'Your request was declined',
    body: `${v.projectName}. The college will contact the team for you.`,
    link: '/company/requests',
  });
  writeAudit(
    approve ? 'Approved contact request' : 'Declined contact request',
    `${v.companyName} → ${v.projectName}`,
  );
  return v;
}

// ---------- Saved projects ----------
export function listSavedProjectIds(): ID[] {
  const co = myCompany();
  return db()
    .savedProjects.filter((s) => s.companyId === co.id)
    .map((s) => s.projectId);
}
export function toggleSavedProject(projectId: ID): { saved: boolean } {
  const co = myCompany();
  const d = db();
  const p = projectById(projectId);
  if (!canViewProject(p)) forbidden();
  const i = d.savedProjects.findIndex((s) => s.companyId === co.id && s.projectId === projectId);
  if (i >= 0) {
    d.savedProjects.splice(i, 1);
    return { saved: false };
  }
  d.savedProjects.push({ companyId: co.id, projectId });
  return { saved: true };
}

// ---------- Challenges ----------
function refreshChallenges() {
  const now = Date.now();
  db().challenges.forEach((c) => {
    if (c.status === 'published' && new Date(c.deadline).getTime() < now) c.status = 'closed';
  });
}
export type ChallengeView = Challenge & {
  companyName: string;
  companyVerified: boolean;
  proposalCount: number;
};
const cview = (c: Challenge): ChallengeView => {
  const co = db().companies.find((x) => x.id === c.companyId)!;
  return {
    ...c,
    companyName: co.name,
    companyVerified: co.status === 'verified',
    proposalCount: db().proposals.filter((p) => p.challengeId === c.id).length,
  };
};

/** Public list: published AND still open. Closed or pending ones are never returned. */
export function listPublicChallenges(): ChallengeView[] {
  refreshChallenges();
  return db()
    .challenges.filter((c) => c.status === 'published')
    .sort((a, b) => a.deadline.localeCompare(b.deadline))
    .map(cview);
}
export function getPublicChallenge(id: ID): ChallengeView {
  refreshChallenges();
  const c = db().challenges.find((x) => x.id === id);
  if (!c || c.status !== 'published') notFound('Challenge');
  return cview(c);
}
export function listMyChallenges(): ChallengeView[] {
  refreshChallenges();
  const u = requireRole('company', 'admin');
  const d = db();
  const list =
    u.role === 'admin' ? d.challenges : d.challenges.filter((c) => c.companyId === myCompany().id);
  return list.map(cview).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
export function createChallenge(input: {
  title: string;
  description: string;
  deadline: string;
}): ChallengeView {
  const co = myCompany();
  if (co.status !== 'verified')
    throw new AppError(
      'FORBIDDEN',
      'Your company must be verified before you can post a challenge.',
      403,
    );
  if (input.title.trim().length < 5)
    invalid('Write a clear title (at least 5 characters).', { field: 'title' });
  if (input.description.trim().length < 20)
    invalid('Describe the challenge (at least 20 characters).', { field: 'description' });
  if (!input.deadline || new Date(input.deadline).getTime() < Date.now())
    invalid('Choose a deadline in the future.', { field: 'deadline' });
  const c: Challenge = {
    id: uid('ch'),
    companyId: co.id,
    title: input.title.trim(),
    description: input.description.trim(),
    deadline: input.deadline,
    status: 'pending_review',
    createdAt: nowIso(),
  };
  db().challenges.unshift(c);
  notify(adminIds(), {
    type: 'request',
    title: 'A challenge is waiting for review',
    body: c.title,
    link: '/admin/requests',
  });
  return cview(c);
}
export function reviewChallenge(id: ID, approve: boolean, reason?: string): ChallengeView {
  requireRole('admin');
  const c = db().challenges.find((x) => x.id === id) ?? notFound('Challenge');
  if (c.status !== 'pending_review') badState('This challenge was already reviewed.');
  if (!approve && !(reason ?? '').trim())
    invalid('Add a reason so the company can fix it.', { field: 'reason' });
  c.status = approve ? 'published' : 'rejected';
  notify(
    db()
      .companyUsers.filter((u) => u.companyId === c.companyId)
      .map((u) => u.id),
    {
      type: 'review',
      title: approve ? 'Your challenge is published' : 'Your challenge needs changes',
      body: approve ? c.title : reason!,
      link: '/company/challenges',
    },
  );
  writeAudit(approve ? 'Published challenge' : 'Rejected challenge', c.title);
  return cview(c);
}
export function closeChallenge(id: ID): ChallengeView {
  const u = requireRole('company', 'admin');
  const c = db().challenges.find((x) => x.id === id) ?? notFound('Challenge');
  if (u.role === 'company' && c.companyId !== myCompany().id) forbidden();
  if (c.status !== 'published') badState('Only published challenges can be closed.');
  c.status = 'closed';
  return cview(c);
}

export function submitProposal(challengeId: ID, input: { text: string; projectId?: ID }): Proposal {
  const u = requireRole('student');
  refreshChallenges();
  const c = db().challenges.find((x) => x.id === challengeId) ?? notFound('Challenge');
  if (c.status !== 'published') badState('This challenge is closed.');
  const m = db().memberships.find(
    (x) => x.studentId === u.id && x.state === 'active' && x.isLeader,
  );
  if (!m) forbidden('Only a team leader can send a proposal.');
  if (input.text.trim().length < 20)
    invalid('Describe your idea in at least 20 characters.', { field: 'text' });
  if (db().proposals.some((p) => p.challengeId === challengeId && p.teamId === m.teamId))
    throw new AppError('ALREADY_REQUESTED', 'Your team already sent a proposal.', 409);
  const pr: Proposal = {
    id: uid('pr'),
    challengeId,
    teamId: m.teamId,
    studentId: u.id,
    teamName: teamById(m.teamId).name,
    text: input.text.trim(),
    projectId: input.projectId,
    createdAt: nowIso(),
  };
  db().proposals.push(pr);
  notify(
    db()
      .companyUsers.filter((x) => x.companyId === c.companyId)
      .map((x) => x.id),
    {
      type: 'request',
      title: 'New proposal on your challenge',
      body: c.title,
      link: '/company/challenges',
    },
  );
  return pr;
}
export function listProposals(challengeId: ID): Proposal[] {
  const u = requireRole('company', 'admin');
  const c = db().challenges.find((x) => x.id === challengeId) ?? notFound('Challenge');
  if (u.role === 'company' && c.companyId !== myCompany().id) forbidden();
  return db().proposals.filter((p) => p.challengeId === challengeId);
}
export function listMyProposals(): Array<Proposal & { challengeTitle: string }> {
  const u = requireRole('student');
  const teamIds = db()
    .memberships.filter((m) => m.studentId === u.id && m.state === 'active')
    .map((m) => m.teamId);
  return db()
    .proposals.filter((p) => teamIds.includes(p.teamId))
    .map((p) => ({
      ...p,
      challengeTitle: db().challenges.find((c) => c.id === p.challengeId)?.title ?? '',
    }));
}
