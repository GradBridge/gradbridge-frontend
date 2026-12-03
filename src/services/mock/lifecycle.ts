import type {
  DefenseResult,
  EvidenceLink,
  Field,
  ID,
  PrivacyLevel,
  Project,
  Readiness,
  ResultMetric,
  ReviewItem,
  SupervisionRequest,
  WizardDraft,
} from '@/types';
import { db, nowIso, uid } from './db';
import {
  adminIds,
  badState,
  forbidden,
  invalid,
  nameOf,
  notFound,
  notify,
  projectById,
  requireLeader,
  requireRole,
  requireSupervisor,
  requireTeamAccess,
  teamById,
  teamUserIds,
  writeAudit,
} from './ctx';

/*
 * in_progress --(leader: submitFinal)--> submitted --(doctor/admin: recordDefense)--> defended
 *   --(leader: submitWizard)--> pending_approval --(doctor: decideReview)--> published | rejected
 * withdrawn: from defended onward. A rejected project can be fixed and re-submitted through the wizard.
 */

// ---------- Supervision requests ----------
export function listSupervisionRequests(): Array<
  SupervisionRequest & {
    projectName: string;
    teamName: string;
    leaderName: string;
    field: Field;
    description?: string;
  }
> {
  const u = requireRole('doctor');
  const d = db();
  return d.supervision
    .filter((s) => s.doctorId === u.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((s) => {
      const p = projectById(s.projectId);
      const leader = d.memberships.find((m) => m.teamId === s.teamId && m.isLeader);
      return {
        ...s,
        projectName: p.name,
        teamName: teamById(s.teamId).name,
        leaderName: leader ? nameOf(leader.studentId) : '',
        field: p.field,
        description: p.description,
      };
    });
}
export function decideSupervision(
  requestId: ID,
  accept: boolean,
  reason?: string,
): SupervisionRequest {
  const u = requireRole('doctor');
  const s = db().supervision.find((x) => x.id === requestId) ?? notFound('Request');
  if (s.doctorId !== u.id) forbidden();
  if (s.status !== 'pending') badState('This request was already answered.');
  if (!accept && !(reason ?? '').trim())
    invalid('Add a short reason so the team can choose another supervisor.', { field: 'reason' });
  s.status = accept ? 'accepted' : 'declined';
  const p = projectById(s.projectId);
  notify(teamUserIds(s.teamId), {
    type: 'request',
    title: accept ? 'Your supervisor accepted' : 'Your supervisor declined',
    body: accept ? `${u.name} will supervise ${p.name}.` : `${u.name}: ${reason}`,
    link: '/student/overview',
  });
  return s;
}
export function requestSupervisor(projectId: ID, doctorId: ID): SupervisionRequest {
  const p = projectById(projectId);
  requireLeader(p);
  const d = db();
  if (!d.doctors.some((x) => x.id === doctorId))
    invalid('Choose a supervisor.', { field: 'doctorId' });
  if (d.supervision.some((s) => s.projectId === projectId && s.status === 'pending'))
    badState('A request is already waiting for an answer.');
  p.supervisorId = doctorId;
  const s: SupervisionRequest = {
    id: uid('sr'),
    projectId,
    teamId: p.teamId,
    doctorId,
    status: 'pending',
    createdAt: nowIso(),
  };
  d.supervision.push(s);
  notify([doctorId], {
    type: 'request',
    title: 'New supervision request',
    body: p.name,
    link: '/doctor/requests',
  });
  return s;
}

// ---------- Final submission ----------
export interface FinalSubmissionInput {
  summary?: string;
  confirmOpenTasks?: boolean;
}
export function submitFinal(projectId: ID, _input: FinalSubmissionInput = {}): Project {
  const p = projectById(projectId);
  requireLeader(p);
  if (p.status !== 'in_progress') badState('The final submission was already sent.');
  const tasks = db().tasks.filter((t) => t.teamId === p.teamId);
  if (tasks.length === 0) badState('Add at least one task before the final submission.');
  p.status = 'submitted';
  p.finalSubmittedAt = nowIso();
  notify([p.supervisorId, ...adminIds()], {
    type: 'project',
    title: `${teamById(p.teamId).name} sent the final submission`,
    body: p.name,
    link: '/doctor/defense',
  });
  return p;
}

// ---------- Defense ----------
export interface DefenseInput {
  result: DefenseResult['result'];
  notes: string;
  date?: string;
}
export function recordDefense(projectId: ID, input: DefenseInput): DefenseResult {
  const p = projectById(projectId);
  const u = requireSupervisor(p);
  if (p.status !== 'submitted')
    badState('A defense can only be recorded after the final submission.');
  if (!input.notes.trim()) invalid('Add a short note about the defense.', { field: 'notes' });
  const r: DefenseResult = {
    id: uid('d'),
    projectId,
    date: input.date ?? nowIso(),
    result: input.result,
    notes: input.notes.trim(),
    recordedById: u.id,
  };
  db().defenses.push(r);
  p.status = 'defended';
  p.defendedAt = r.date;
  // A doctor recording their own project's defense is routine; the college recording one is an admin decision.
  if (u.role === 'admin') writeAudit('Recorded defense', p.name);
  notify(teamUserIds(p.teamId), {
    type: 'project',
    title: 'Your defense result is recorded',
    body:
      input.result === 'failed'
        ? 'See the notes from your supervisor.'
        : 'You can now publish your project.',
    link: '/student/publish',
  });
  return r;
}
export function listDefenseResults(): Array<
  DefenseResult & { projectName: string; teamName: string }
> {
  const u = requireRole('doctor', 'admin');
  const d = db();
  return d.defenses
    .filter((r) => u.role === 'admin' || projectById(r.projectId).supervisorId === u.id)
    .map((r) => ({
      ...r,
      projectName: projectById(r.projectId).name,
      teamName: teamById(projectById(r.projectId).teamId).name,
    }));
}
export function getDefenseResult(projectId: ID): DefenseResult | null {
  const p = projectById(projectId);
  requireTeamAccess(p.teamId);
  return (
    db()
      .defenses.filter((r) => r.projectId === projectId)
      .pop() ?? null
  );
}

// ---------- Upload wizard ----------
export function saveDraft(
  projectId: ID,
  draft: Partial<Omit<WizardDraft, 'projectId' | 'savedAt'>>,
): WizardDraft {
  const p = projectById(projectId);
  requireLeader(p);
  const d = db();
  const prev = d.drafts.find((x) => x.projectId === projectId);
  const base: WizardDraft = prev ?? {
    projectId,
    step: 1,
    savedAt: nowIso(),
    problem: p.problem,
    solution: p.solution,
    results: p.results,
    technologies: p.technologies,
    field: p.field,
    readiness: p.readiness,
    evidence: p.evidence,
    privacy: null,
    consent: false,
  };
  const next = { ...base, ...draft, projectId, savedAt: nowIso() } as WizardDraft;
  d.drafts = d.drafts.filter((x) => x.projectId !== projectId).concat(next);
  return next;
}

export interface WizardInput {
  problem: string;
  solution: string;
  results: ResultMetric[];
  technologies: string[];
  field: Field;
  readiness: Readiness;
  evidence: EvidenceLink[];
  privacy: PrivacyLevel;
  consent: boolean;
}
export function submitWizard(projectId: ID, input: WizardInput): Project {
  const p = projectById(projectId);
  requireLeader(p);
  if (p.status !== 'defended' && p.status !== 'rejected')
    badState('You can publish only after your defense is recorded.');
  const defense = db()
    .defenses.filter((r) => r.projectId === projectId)
    .pop();
  if (p.status === 'defended' && defense?.result === 'failed')
    badState('Publishing is not available after a failed defense. Talk to your supervisor.');
  if (input.problem.trim().length < 20)
    invalid('Describe the problem in at least 20 characters.', { field: 'problem' });
  if (input.solution.trim().length < 20)
    invalid('Describe the solution in at least 20 characters.', { field: 'solution' });
  if (input.results.filter((r) => r.label.trim() && r.value.trim()).length < 1)
    invalid('Add at least one result.', { field: 'results' });
  if (!input.privacy) invalid('Choose who can see the project.', { field: 'privacy' });
  if (!input.consent) invalid('You must agree to publish before submitting.', { field: 'consent' });
  Object.assign(p, {
    problem: input.problem.trim(),
    solution: input.solution.trim(),
    results: input.results.filter((r) => r.label.trim() && r.value.trim()),
    technologies: input.technologies,
    field: input.field,
    readiness: input.readiness,
    evidence: input.evidence,
    privacy: input.privacy,
    status: 'pending_approval',
    review: { decision: 'pending', consentGiven: true, consentAt: nowIso() },
  });
  db().drafts = db().drafts.filter((x) => x.projectId !== projectId);
  notify([p.supervisorId], {
    type: 'review',
    title: `${teamById(p.teamId).name} is waiting for your review`,
    body: p.name,
    link: '/doctor/reviews',
  });
  return p;
}

// ---------- Review ----------
export function listReviews(): ReviewItem[] {
  const u = requireRole('doctor', 'admin');
  return db()
    .projects.filter(
      (p) =>
        p.review &&
        (u.role === 'admin' || p.supervisorId === u.id) &&
        (p.status === 'pending_approval' || p.status === 'published' || p.status === 'rejected'),
    )
    .map((p) => ({
      projectId: p.id,
      projectName: p.name,
      teamName: teamById(p.teamId).name,
      field: p.field,
      department: p.department,
      status: p.status,
      reviewDecision: p.review!.decision,
      reason: p.review!.reason,
      submittedAt: p.review!.consentAt,
    }));
}
export function decideReview(
  projectId: ID,
  decision: 'approved' | 'rejected',
  reason?: string,
): Project {
  const p = projectById(projectId);
  const u = requireSupervisor(p);
  if (p.status !== 'pending_approval') badState('This project is not waiting for review.');
  if (decision === 'rejected' && (reason ?? '').trim().length < 10)
    invalid('Explain what to fix (at least 10 characters) so the team can resubmit.', {
      field: 'reason',
    });
  p.review = {
    ...p.review!,
    decision,
    reason: decision === 'rejected' ? reason!.trim() : undefined,
    decidedAt: nowIso(),
    decidedById: u.id,
  };
  p.status = decision === 'approved' ? 'published' : 'rejected';
  if (decision === 'approved') p.publishedAt = nowIso();
  notify(teamUserIds(p.teamId), {
    type: 'review',
    title: decision === 'approved' ? 'Your project is published' : 'Your project needs changes',
    body: decision === 'approved' ? p.name : reason!,
    link: decision === 'approved' ? `/projects/${p.id}` : '/student/publish',
  });
  writeAudit(decision === 'approved' ? 'Approved project' : 'Rejected project', p.name);
  return p;
}

// ---------- Withdraw and privacy ----------
export function withdrawProject(projectId: ID): Project {
  const p = projectById(projectId);
  requireLeader(p, true);
  if (!['defended', 'pending_approval', 'published', 'rejected'].includes(p.status))
    badState('You can withdraw a project only after the defense.');
  p.status = 'withdrawn';
  notify([p.supervisorId, ...teamUserIds(p.teamId)], {
    type: 'project',
    title: 'Project withdrawn',
    body: p.name,
    link: '/student/overview',
  });
  return p;
}
export function setPrivacy(projectId: ID, privacy: PrivacyLevel): Project {
  const p = projectById(projectId);
  requireLeader(p);
  if (!['defended', 'pending_approval', 'published', 'rejected'].includes(p.status))
    badState('Privacy can be set after your defense.');
  p.privacy = privacy;
  return p;
}
export function setEvidenceVisibility(projectId: ID, evidenceId: ID, allowed: boolean): Project {
  const p = projectById(projectId);
  requireLeader(p);
  const e = p.evidence.find((x) => x.id === evidenceId) ?? notFound('Link');
  e.allowed = allowed;
  return p;
}
