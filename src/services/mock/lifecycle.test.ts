import { db } from './db';
import * as lifecycle from './lifecycle';
import * as teams from './teams';
import * as work from './workspace';
import * as projects from './projects';
import { ACCOUNTS, as, expectCode, freshDb } from './testing';
import { progressOf, healthOf } from '@/utils/progress';

beforeEach(freshDb);

const wizard = {
  problem: 'Students cannot find free rooms during exam weeks quickly.',
  solution: 'A map that shows which rooms are free right now and books them.',
  results: [{ label: 'Rooms found', value: '95%' }],
  technologies: ['React'],
  field: 'Web' as const,
  readiness: 'prototype' as const,
  evidence: [],
  privacy: 'public' as const,
  consent: true,
};

function newProjectAsYara() {
  as(ACCOUNTS.yara);
  return teams.createProject({ name: 'Room Finder', field: 'Web', supervisorId: 'u-dalia' })
    .project;
}

describe('project lifecycle', () => {
  it('runs the whole journey: create → task → final → defense → wizard → review → published', () => {
    const p = newProjectAsYara();
    expect(p.status).toBe('in_progress');
    const task = work.createTask(p.teamId, {
      phase: 'Proposal',
      title: 'Write proposal',
      dueDate: new Date(Date.now() + 86400000).toISOString(),
    });
    work.updateTask(task.id, { status: 'done', completionNote: 'Proposal written and approved.' });
    expect(lifecycle.submitFinal(p.id).status).toBe('submitted');
    as(ACCOUNTS.dalia);
    expect(lifecycle.recordDefense(p.id, { result: 'passed', notes: 'Good demo.' }).result).toBe(
      'passed',
    );
    expect(db().projects.find((x) => x.id === p.id)?.status).toBe('defended');
    as(ACCOUNTS.yara);
    expect(lifecycle.submitWizard(p.id, wizard).status).toBe('pending_approval');
    as(ACCOUNTS.dalia);
    expect(lifecycle.decideReview(p.id, 'approved').status).toBe('published');
    as(null);
    expect(projects.listProjects({ q: 'Room Finder' }).items.map((x) => x.id)).toContain(p.id);
  });

  it('cannot submit the final submission with no tasks', () => {
    const p = newProjectAsYara();
    expectCode(() => lifecycle.submitFinal(p.id), 'INVALID_STATE');
  });

  it('cannot record a defense unless the project is submitted', () => {
    as(ACCOUNTS.dalia);
    expectCode(
      () => lifecycle.recordDefense('p-t04', { result: 'passed', notes: 'x' }),
      'INVALID_STATE',
    );
  });

  it('only the supervising doctor can record the defense', () => {
    as(ACCOUNTS.karim);
    expectCode(
      () => lifecycle.recordDefense('p-t05', { result: 'passed', notes: 'x' }),
      'FORBIDDEN',
    );
    as(ACCOUNTS.dalia);
    expect(
      lifecycle.recordDefense('p-t05', { result: 'passed', notes: 'Clear demo.' }).projectId,
    ).toBe('p-t05');
  });

  it('only the leader can submit the final submission', () => {
    as(ACCOUNTS.omar);
    expectCode(() => lifecycle.submitFinal('p-t04'), 'FORBIDDEN');
    as(ACCOUNTS.nour);
    expect(lifecycle.submitFinal('p-t04').status).toBe('submitted');
    expectCode(() => lifecycle.submitFinal('p-t04'), 'INVALID_STATE');
  });

  it('the wizard needs a defended project, consent and a privacy level', () => {
    as(ACCOUNTS.nour);
    expectCode(() => lifecycle.submitWizard('p-t04', wizard), 'INVALID_STATE'); // still in progress
    as(ACCOUNTS.dalia);
    // p-t06 is defended and belongs to another team, Nour is not its leader
    as(ACCOUNTS.nour);
    expectCode(() => lifecycle.submitWizard('p-t06', wizard), 'FORBIDDEN');
    const p = newProjectAsYara();
    work.createTask(p.teamId, {
      phase: 'Proposal',
      title: 'T',
      dueDate: new Date(Date.now() + 86400000).toISOString(),
    });
    lifecycle.submitFinal(p.id);
    as(ACCOUNTS.dalia);
    lifecycle.recordDefense(p.id, { result: 'passed_with_notes', notes: 'Fix the report.' });
    as(ACCOUNTS.yara);
    expectCode(() => lifecycle.submitWizard(p.id, { ...wizard, consent: false }), 'VALIDATION');
    expectCode(() => lifecycle.submitWizard(p.id, { ...wizard, problem: 'short' }), 'VALIDATION');
  });

  it('rejection needs a reason and the team can resubmit', () => {
    as(ACCOUNTS.salma);
    expectCode(() => lifecycle.decideReview('p-t07', 'rejected', 'no'), 'VALIDATION');
    expect(
      lifecycle.decideReview('p-t07', 'rejected', 'Add measurable results to the report.').status,
    ).toBe('rejected');
    // not reviewable twice
    expectCode(() => lifecycle.decideReview('p-t07', 'approved'), 'INVALID_STATE');
    const leader = db().memberships.find((m) => m.teamId === 'team-07' && m.isLeader)!;
    as(db().users.find((u) => u.id === leader.studentId)!.email);
    expect(lifecycle.submitWizard('p-t07', wizard).status).toBe('pending_approval');
  });

  it('withdraw is only possible from defended onward', () => {
    as(ACCOUNTS.nour);
    expectCode(() => lifecycle.withdrawProject('p-t04'), 'INVALID_STATE');
    as(ACCOUNTS.admin);
    expect(lifecycle.withdrawProject('p-t06').status).toBe('withdrawn');
    expect(lifecycle.withdrawProject('p-1').status).toBe('withdrawn');
    as(null);
    expect(
      projects.listProjects({ q: 'CareConnect' }).items.find((x) => x.id === 'p-1'),
    ).toBeUndefined();
  });

  it('a student can only have one active project', () => {
    as(ACCOUNTS.nour);
    expectCode(
      () => teams.createProject({ name: 'Another one', field: 'AI', supervisorId: 'u-dalia' }),
      'ALREADY_IN_PROJECT',
    );
  });

  it('a task finished after its due date is late, and "done" needs a note', () => {
    as(ACCOUNTS.nour);
    const lateTask = db().tasks.find(
      (t) => t.teamId === 'team-04' && t.title === 'Define the SMS reminder rules',
    )!; // overdue
    expectCode(() => work.updateTask(lateTask.id, { status: 'done' }), 'VALIDATION');
    const done = work.updateTask(lateTask.id, {
      status: 'done',
      completionNote: 'Rules agreed with the supervisor.',
    });
    expect(done.isLate).toBe(true);
    const onTime = work.createTask('team-04', {
      phase: 'Testing',
      title: 'Smoke test',
      dueDate: new Date(Date.now() + 5 * 86400000).toISOString(),
    });
    expect(
      work.updateTask(onTime.id, { status: 'done', completionNote: 'Passed all checks.' }).isLate,
    ).toBe(false);
  });

  it('only the leader or the assignee may change a task; only the leader edits details', () => {
    const t = db().tasks.find(
      (x) => x.teamId === 'team-04' && x.assigneeId === 'u-omar' && x.status === 'todo',
    )!;
    as(ACCOUNTS.nour); // leader
    expect(work.updateTask(t.id, { title: 'Renamed' }).title).toBe('Renamed');
    as(ACCOUNTS.omar); // assignee
    expectCode(() => work.updateTask(t.id, { title: 'Nope' }), 'FORBIDDEN');
    expect(work.updateTask(t.id, { status: 'in_progress' }).status).toBe('in_progress');
  });

  it('removing a member unassigns their open tasks', () => {
    as(ACCOUNTS.nour);
    const m = db().memberships.find((x) => x.studentId === 'u-mariam')!;
    teams.removeMember(m.id);
    const open = db().tasks.filter((t) => t.teamId === 'team-04' && t.status !== 'done');
    expect(open.some((t) => t.assigneeId === 'u-mariam')).toBe(false);
  });
});

describe('seed data rules', () => {
  it('Team 04 has the documented phase progress and an uneven participation split', () => {
    as(ACCOUNTS.nour);
    const tasks = work.listTasks('team-04');
    const pct = (phase: string) => {
      const x = tasks.filter((t) => t.phase === phase);
      return Math.round((x.filter((t) => t.status === 'done').length / (x.length || 1)) * 100);
    };
    expect(
      ['Proposal', 'SRS', 'Design', 'Implementation', 'Testing', 'Documentation'].map(pct),
    ).toEqual([100, 100, 60, 20, 0, 40]);
    expect(progressOf(tasks)).toBe(44);
    const rows = work.getParticipation('team-04');
    expect(rows.reduce((s, r) => s + r.percent, 0)).toBe(100);
    expect(rows.find((r) => r.studentId === 'u-mariam')?.percent).toBe(15);
    expect(rows.find((r) => r.studentId === 'u-nour')?.percent).toBeGreaterThan(25);
    expect(work.listChat('team-04')).toHaveLength(40);
    expect(work.listQuestions('team-04')).toHaveLength(3);
    expect(work.listWeeklyReports('team-04')).toHaveLength(3);
  });
  it('health uses one rule: overdue ⇒ late, behind plan ⇒ at risk, else on track', () => {
    as(ACCOUNTS.dalia);
    const byTeam = Object.fromEntries(work.listTeamSummaries().map((s) => [s.teamId, s.health]));
    expect(byTeam['team-04']).toBe('late'); // one overdue task
    expect(byTeam['team-01']).toBe('on_track');
    expect(byTeam['team-02']).toBeUndefined(); // supervised by Dr. Karim
    as(ACCOUNTS.karim);
    expect(work.listTeamSummaries().find((s) => s.teamId === 'team-02')?.health).toBe('at_risk');
    as(ACCOUNTS.admin);
    expect(work.listTeamSummaries().find((s) => s.teamId === 'team-03')?.health).toBe('late');
    expect(
      healthOf([], {
        startDate: new Date().toISOString(),
        endDate: new Date(Date.now() + 864e5).toISOString(),
      }),
    ).toBe('on_track');
  });
});

describe('workspace after publishing', () => {
  it('getMyWorkspace keeps returning a published or withdrawn project, and a second project is refused', () => {
    freshDb();
    const email = db().users.find((u) => u.id === 'u-g1-1')!.email; // member of a published project
    as(email);
    const ws = teams.getMyWorkspace();
    expect(ws.membership).toBe('active');
    expect(ws.project?.status).toBe('published');
    expectCode(() => teams.createProject({ name: 'Another one', field: 'AI', supervisorId: 'u-dalia' }), 'ALREADY_IN_PROJECT');
    as(ACCOUNTS.admin);
    lifecycle.withdrawProject('p-1');
    as(email);
    expect(teams.getMyWorkspace().project?.status).toBe('withdrawn');
  });
});
