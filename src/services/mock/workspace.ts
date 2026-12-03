import type {
  Answer,
  ChatMessage,
  ID,
  Meeting,
  MeetingInput,
  ParticipationRow,
  Question,
  Task,
  TaskInput,
  TaskStatus,
  TeamSummary,
  WeeklyReport,
} from '@/types';
import { PHASES } from '@/types';
import { healthOf, overdueCount, phaseProgress, progressOf } from '@/utils/progress';
import { db, nowIso, uid } from './db';
import {
  activeMembers,
  badState,
  forbidden,
  invalid,
  isLeader,
  nameOf,
  notFound,
  notify,
  projectById,
  requireLeader,
  requireRole,
  requireSupervisor,
  requireTeamAccess,
  requireUser,
  teamById,
  teamUserIds,
} from './ctx';

// ---------- Tasks ----------
export function listTasks(teamId: ID): Task[] {
  requireTeamAccess(teamId);
  return db()
    .tasks.filter((t) => t.teamId === teamId)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
}

export function createTask(teamId: ID, input: TaskInput): Task {
  const team = teamById(teamId);
  const project = projectById(team.projectId);
  requireLeader(project);
  if (project.status !== 'in_progress')
    badState('Tasks can only be added while the project is in progress.');
  if (!input.title.trim()) invalid('Give the task a title.', { field: 'title' });
  if (!input.dueDate) invalid('Choose a due date.', { field: 'dueDate' });
  if (input.assigneeId && !activeMembers(teamId).some((m) => m.studentId === input.assigneeId))
    invalid('Assign the task to a team member.', { field: 'assigneeId' });
  const task: Task = {
    id: uid('t'),
    teamId,
    phase: input.phase,
    title: input.title.trim(),
    description: input.description?.trim() ?? '',
    startDate: input.startDate ?? nowIso(),
    dueDate: input.dueDate,
    status: 'todo',
    isLate: false,
    assigneeId: input.assigneeId ?? null,
  };
  db().tasks.push(task);
  if (task.assigneeId)
    notify([task.assigneeId], {
      type: 'project',
      title: 'New task assigned to you',
      body: task.title,
      link: '/student/tasks',
    });
  return task;
}

export interface TaskPatch {
  title?: string;
  description?: string;
  phase?: Task['phase'];
  dueDate?: string;
  assigneeId?: ID | null;
  status?: TaskStatus;
  completionNote?: string;
}

/** Completing needs a short note (the "explained submission"); finishing after the due date sets isLate. */
export function updateTask(taskId: ID, patch: TaskPatch): Task {
  const u = requireRole('student');
  const t = db().tasks.find((x) => x.id === taskId) ?? notFound('Task');
  const leader = isLeader(u.id, t.teamId);
  const assignee = t.assigneeId === u.id;
  if (!leader && !assignee)
    forbidden('Only the leader or the person assigned can change this task.');
  const structural =
    patch.title !== undefined ||
    patch.phase !== undefined ||
    patch.dueDate !== undefined ||
    patch.assigneeId !== undefined ||
    patch.description !== undefined;
  if (structural && !leader) forbidden('Only the team leader can edit task details.');
  if (patch.title !== undefined && !patch.title.trim())
    invalid('Give the task a title.', { field: 'title' });
  if (patch.assigneeId && !activeMembers(t.teamId).some((m) => m.studentId === patch.assigneeId))
    invalid('Assign the task to a team member.', { field: 'assigneeId' });
  Object.assign(t, {
    ...(patch.title !== undefined && { title: patch.title.trim() }),
    ...(patch.description !== undefined && { description: patch.description }),
    ...(patch.phase !== undefined && { phase: patch.phase }),
    ...(patch.dueDate !== undefined && { dueDate: patch.dueDate }),
    ...(patch.assigneeId !== undefined && { assigneeId: patch.assigneeId }),
  });
  if (patch.status && patch.status !== t.status) {
    if (patch.status === 'done') {
      const note = (patch.completionNote ?? t.completionNote ?? '').trim();
      if (note.length < 3)
        invalid('Add a short note about what you finished.', { field: 'completionNote' });
      t.completionNote = note;
      t.completedAt = nowIso();
      t.isLate = new Date(t.completedAt).getTime() > new Date(t.dueDate).getTime();
    } else {
      t.completedAt = undefined;
      t.isLate = false;
    }
    t.status = patch.status;
  }
  return t;
}

export function deleteTask(taskId: ID): void {
  const t = db().tasks.find((x) => x.id === taskId) ?? notFound('Task');
  requireLeader(projectById(teamById(t.teamId).projectId));
  db().tasks = db().tasks.filter((x) => x.id !== taskId);
}

// ---------- Weekly reports ----------
export function listWeeklyReports(teamId: ID): WeeklyReport[] {
  const u = requireTeamAccess(teamId);
  const list = db()
    .reports.filter((r) => r.teamId === teamId)
    .sort((a, b) => b.sentAt.localeCompare(a.sentAt));
  if (u.role === 'doctor')
    list.forEach((r) => {
      r.readByDoctor = true;
    });
  return list;
}
export function listDoctorReports(): Array<
  WeeklyReport & { teamName: string; projectName: string }
> {
  const u = requireRole('doctor');
  const d = db();
  const mine = new Set(d.projects.filter((p) => p.supervisorId === u.id).map((p) => p.teamId));
  return d.reports
    .filter((r) => mine.has(r.teamId))
    .sort((a, b) => b.sentAt.localeCompare(a.sentAt))
    .map((r) => ({
      ...r,
      teamName: teamById(r.teamId).name,
      projectName: projectById(teamById(r.teamId).projectId).name,
    }));
}
export function markReportRead(reportId: ID): void {
  const r = db().reports.find((x) => x.id === reportId) ?? notFound('Report');
  requireSupervisor(projectById(teamById(r.teamId).projectId));
  r.readByDoctor = true;
}
export interface WeeklyReportInput {
  weekOf?: string;
  completed: string[];
  next: string;
  blockers: string;
}
export function sendWeeklyReport(teamId: ID, input: WeeklyReportInput): WeeklyReport {
  const team = teamById(teamId);
  const project = projectById(team.projectId);
  const u = requireLeader(project);
  const completed = input.completed.map((c) => c.trim()).filter(Boolean);
  if (completed.length === 0)
    invalid('List at least one thing you completed.', { field: 'completed' });
  if (!input.next.trim()) invalid('Say what you plan to do next week.', { field: 'next' });
  const r: WeeklyReport = {
    id: uid('w'),
    teamId,
    authorId: u.id,
    weekOf: input.weekOf ?? nowIso(),
    completed,
    next: input.next.trim(),
    blockers: input.blockers.trim() || 'None',
    sentAt: nowIso(),
    readByDoctor: false,
  };
  db().reports.unshift(r);
  notify([project.supervisorId], {
    type: 'report',
    title: `${team.name} sent a weekly report`,
    body: project.name,
    link: '/doctor/reports',
  });
  return r;
}

// ---------- Chat and Q&A ----------
export function listChat(teamId: ID): ChatMessage[] {
  requireTeamAccess(teamId);
  return db()
    .chat.filter((m) => m.teamId === teamId)
    .sort((a, b) => a.sentAt.localeCompare(b.sentAt));
}
export function sendChat(teamId: ID, body: string): ChatMessage {
  const u = requireTeamAccess(teamId);
  if (!body.trim()) invalid('Write a message first.', { field: 'body' });
  const m: ChatMessage = {
    id: uid('c'),
    teamId,
    authorId: u.id,
    authorName: u.name,
    body: body.trim(),
    sentAt: nowIso(),
  };
  db().chat.push(m);
  return m;
}
export function listQuestions(teamId: ID): Question[] {
  requireTeamAccess(teamId);
  return db()
    .questions.filter((q) => q.teamId === teamId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
export function askQuestion(teamId: ID, input: { title: string; body: string }): Question {
  const u = requireRole('student');
  requireTeamAccess(teamId);
  if (input.title.trim().length < 5)
    invalid('Write a clear question title (at least 5 characters).', { field: 'title' });
  const q: Question = {
    id: uid('q'),
    teamId,
    authorId: u.id,
    authorName: u.name,
    title: input.title.trim(),
    body: input.body.trim(),
    status: 'open',
    createdAt: nowIso(),
    answers: [],
  };
  db().questions.push(q);
  notify([projectById(teamById(teamId).projectId).supervisorId], {
    type: 'project',
    title: 'New question from a team',
    body: q.title,
    link: '/doctor/projects',
  });
  return q;
}
export function answerQuestion(questionId: ID, body: string): Question {
  const q = db().questions.find((x) => x.id === questionId) ?? notFound('Question');
  const u = requireTeamAccess(q.teamId);
  if (!body.trim()) invalid('Write an answer first.', { field: 'body' });
  const a: Answer = {
    id: uid('a'),
    authorId: u.id,
    authorName: u.name,
    body: body.trim(),
    at: nowIso(),
  };
  q.answers.push(a);
  if (u.role === 'doctor') q.status = 'answered';
  if (u.id !== q.authorId)
    notify([q.authorId], {
      type: 'project',
      title: 'Your question has an answer',
      body: q.title,
      link: '/student/qa',
    });
  return q;
}

// ---------- Participation ----------
/** score = 4 per done task + 2 per explained submission (done task with a note) + 1 per chat message; shown as a share of 100. */
export function getParticipation(teamId: ID): ParticipationRow[] {
  requireTeamAccess(teamId);
  const d = db();
  const rows = activeMembers(teamId).map((m) => {
    const done = d.tasks.filter(
      (t) => t.teamId === teamId && t.status === 'done' && t.assigneeId === m.studentId,
    );
    const explained = done.filter((t) => (t.completionNote ?? '').trim().length > 0).length;
    const messages = d.chat.filter((c) => c.teamId === teamId && c.authorId === m.studentId).length;
    const score = done.length * 4 + explained * 2 + messages;
    return {
      studentId: m.studentId,
      name: nameOf(m.studentId),
      tasksDone: done.length,
      explainedSubmissions: explained,
      messages,
      score,
    };
  });
  const total = rows.reduce((s, r) => s + r.score, 0) || 1;
  const raw = rows.map((r) => (r.score / total) * 100);
  const floors = raw.map(Math.floor);
  let left = 100 - floors.reduce((s, x) => s + x, 0);
  raw
    .map((v, i) => ({ i, rem: v - floors[i] }))
    .sort((a, b) => b.rem - a.rem)
    .forEach(({ i }) => {
      if (left > 0) {
        floors[i] += 1;
        left -= 1;
      }
    });
  return rows.map(({ score: _s, ...r }, i) => ({
    ...r,
    percent: rows.every((x) => x.score === 0) ? 0 : floors[i],
  }));
}

// ---------- Meetings ----------
export function listMeetings(
  teamId?: ID,
): Array<Meeting & { teamName: string; projectName: string }> {
  const u = requireUser();
  const d = db();
  const mine = d.meetings.filter((m) => {
    if (teamId && m.teamId !== teamId) return false;
    if (u.role === 'doctor') return m.doctorId === u.id;
    if (u.role === 'student') return activeMembers(m.teamId).some((x) => x.studentId === u.id);
    return u.role === 'admin';
  });
  return mine.map((m) => ({
    ...m,
    teamName: teamById(m.teamId).name,
    projectName: projectById(teamById(m.teamId).projectId).name,
  }));
}
export function saveMeeting(teamId: ID, input: MeetingInput): Meeting {
  const project = projectById(teamById(teamId).projectId);
  const u = requireSupervisor(project);
  if (input.day < 0 || input.day > 6) invalid('Choose a day of the week.', { field: 'day' });
  if (!/^\d{2}:\d{2}$/.test(input.time)) invalid('Enter a time like 11:00.', { field: 'time' });
  if (!input.location.trim()) invalid('Enter a location.', { field: 'location' });
  const d = db();
  let m = d.meetings.find((x) => x.teamId === teamId);
  if (m) Object.assign(m, input);
  else {
    m = { id: uid('mt'), teamId, doctorId: u.id, ...input };
    d.meetings.push(m);
  }
  notify(teamUserIds(teamId), {
    type: 'project',
    title: 'Weekly meeting updated',
    body: `${input.time}, ${input.location}`,
    link: '/student/overview',
  });
  return m;
}

// ---------- Team summaries (doctor, admin) ----------
function summary(teamId: ID): TeamSummary {
  const d = db();
  const team = teamById(teamId);
  const p = projectById(team.projectId);
  const tasks = d.tasks.filter((t) => t.teamId === teamId);
  const phases = phaseProgress(tasks);
  const current =
    phases.find((x) => x.total > 0 && x.percent < 100)?.phase ?? PHASES[PHASES.length - 1];
  const reps = d.reports
    .filter((r) => r.teamId === teamId)
    .sort((a, b) => b.sentAt.localeCompare(a.sentAt));
  return {
    teamId,
    teamName: team.name,
    projectId: p.id,
    projectName: p.name,
    projectStatus: p.status,
    supervisorId: p.supervisorId,
    supervisorName: nameOf(p.supervisorId),
    memberCount: activeMembers(teamId).length,
    progress: progressOf(tasks),
    health: healthOf(tasks, team),
    overdue: overdueCount(tasks),
    currentPhase: current,
    lastReportAt: reps[0]?.sentAt ?? null,
    unreadReports: reps.filter((r) => !r.readByDoctor).length,
  };
}
export function listTeamSummaries(): TeamSummary[] {
  const u = requireRole('doctor', 'admin');
  const d = db();
  return d.teams
    .filter((t) =>
      d.projects.some(
        (p) =>
          p.id === t.projectId &&
          p.status !== 'published' &&
          p.status !== 'withdrawn' &&
          (u.role === 'admin' || p.supervisorId === u.id),
      ),
    )
    .filter((t) => d.supervision.some((s) => s.teamId === t.id && s.status === 'accepted'))
    .map((t) => summary(t.id));
}
export function getTeamSummary(teamId: ID): TeamSummary {
  requireTeamAccess(teamId);
  return summary(teamId);
}
