import { Link } from 'react-router-dom';
import { useQueries } from '@tanstack/react-query';
import { CalendarClock, FileText, ListChecks, MessageSquare } from 'lucide-react';
import { Badge, Card, ProgressBar, buttonStyles, type ProgressTone } from '@/components/ui';
import { PageHeader, StatusBadge } from '@/components/patterns';
import { ErrorState, LoadingState } from '@/components/states';
import { paths } from '@/routes/paths';
import { communicationApi, doctorApi, reportsApi, tasksApi } from '@/services/api';
import { qk } from '@/services/queryKeys';
import type { Project, ProgressHealth, Task, TeamDetail } from '@/types';
import { formatDate, timeAgo } from '@/utils/format';
import { healthOf, isOverdue, overdueCount, phaseProgress, progressOf } from '@/utils/progress';
import { formatMeeting, nextMeetingDate } from '../meeting';
import styles from '../Dashboard.module.css';

const TONE: Record<ProgressHealth, ProgressTone> = {
  on_track: 'success',
  at_risk: 'warning',
  late: 'danger',
};
const WEEK_MS = 7 * 86400000;

interface Props {
  firstName: string;
  userId: string;
  team: TeamDetail;
  project: Project;
  isLeader: boolean;
}

/** Dashboard for a student who is an active team member. */
export function ProjectDashboard({ firstName, userId, team, project, isLeader }: Props) {
  const [tasksQ, chatQ, reportsQ, meetingsQ] = useQueries({
    queries: [
      { queryKey: qk.tasks(team.id), queryFn: () => tasksApi.listTasks(team.id) },
      { queryKey: qk.chat(team.id), queryFn: () => communicationApi.listChat(team.id) },
      { queryKey: qk.weeklyReports(team.id), queryFn: () => reportsApi.listWeeklyReports(team.id) },
      { queryKey: qk.meetings(team.id), queryFn: () => doctorApi.listMeetings(team.id) },
    ],
  });
  const all = [tasksQ, chatQ, reportsQ, meetingsQ];
  const failed = all.find((q) => q.isError);

  const header = (
    <PageHeader
      title={`Welcome back, ${firstName}`}
      description={`${project.name} · ${team.name} · Supervisor: ${team.supervisorName}`}
      action={<PrimaryAction project={project} isLeader={isLeader} />}
    />
  );

  if (failed)
    return (
      <div className="page">
        {header}
        <ErrorState
          error={failed.error}
          onRetry={() => all.forEach((q) => void q.refetch())}
          retrying={all.some((q) => q.isRefetching)}
        />
      </div>
    );
  if (all.some((q) => q.isPending))
    return (
      <div className="page">
        {header}
        <LoadingState variant="cards" />
      </div>
    );

  const tasks = tasksQ.data ?? [];
  const now = new Date();
  const progress = progressOf(tasks);
  const doneCount = tasks.filter((t) => t.status === 'done').length;
  const health = healthOf(tasks, team, now);
  const overdue = overdueCount(tasks, now);
  const phases = phaseProgress(tasks);
  const currentPhase =
    phases.find((p) => p.total > 0 && p.percent < 100)?.phase ?? phases[phases.length - 1].phase;

  const mine = tasks
    .filter((t) => t.assigneeId === userId && t.status !== 'done')
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const thisWeek = mine.filter(
    (t) => isOverdue(t, now) || new Date(t.dueDate).getTime() - now.getTime() <= WEEK_MS,
  );

  const feed = [
    ...(chatQ.data ?? []).slice(-6).map((m) => ({
      id: m.id,
      kind: 'Chat' as const,
      who: m.authorName,
      text: m.body,
      at: m.sentAt,
    })),
    ...(reportsQ.data ?? []).slice(0, 3).map((r) => ({
      id: r.id,
      kind: 'Weekly report' as const,
      who: 'Team leader',
      text: `Next week: ${r.next}`,
      at: r.sentAt,
    })),
  ]
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 4);

  const meeting = (meetingsQ.data ?? [])[0];

  return (
    <div className="page">
      {header}
      <div className={styles.grid}>
        <Card
          as="section"
          aria-labelledby="dash-progress"
          className={styles.wide}
          header={
            <h2 id="dash-progress" className={styles.cardTitle}>
              Project progress
            </h2>
          }
        >
          <div className={styles.progressTop}>
            <StatusBadge kind="health" value={health} />
            <span>Current phase: {currentPhase}</span>
            <span>
              {overdue === 0
                ? 'No overdue tasks'
                : `${overdue} overdue task${overdue === 1 ? '' : 's'}`}
            </span>
          </div>
          <ProgressBar
            label="Overall project progress"
            value={progress}
            tone={TONE[health]}
            valueText={`${progress}% (${doneCount} of ${tasks.length} tasks done)`}
          />
          <Link to={paths.student.progress()} className={styles.inlineLink}>
            See phases, timeline and participation
          </Link>
        </Card>

        <Card
          as="section"
          aria-labelledby="dash-tasks"
          header={
            <h2 id="dash-tasks" className={styles.cardTitle}>
              <ListChecks size={20} aria-hidden="true" /> My tasks this week
            </h2>
          }
        >
          {thisWeek.length > 0 ? (
            <ul className={styles.list}>
              {thisWeek.map((t) => (
                <TaskRow key={t.id} task={t} late={isOverdue(t, now)} />
              ))}
            </ul>
          ) : (
            <p className={styles.muted}>
              Nothing is due this week.
              {mine[0] ? ` Next up: ${mine[0].title}, due ${formatDate(mine[0].dueDate)}.` : ''}
            </p>
          )}
          <Link to={paths.student.tasks} className={styles.inlineLink}>
            Open all tasks
          </Link>
        </Card>

        <Card
          as="section"
          aria-labelledby="dash-meeting"
          header={
            <h2 id="dash-meeting" className={styles.cardTitle}>
              <CalendarClock size={20} aria-hidden="true" /> Next meeting
            </h2>
          }
        >
          {meeting ? (
            <>
              <p className={styles.strong}>{formatMeeting(nextMeetingDate(meeting, now))}</p>
              <p className={styles.muted}>
                {meeting.location} · {meeting.repeatWeekly ? 'Repeats every week' : 'One time'} ·
                Reminder {meeting.reminder === 'scheduled' ? 'scheduled' : 'not set'}
              </p>
            </>
          ) : (
            <p className={styles.muted}>
              No meeting is set yet. {team.supervisorName} sets the weekly meeting.
            </p>
          )}
        </Card>

        <Card
          as="section"
          aria-labelledby="dash-feed"
          className={styles.wide}
          header={
            <h2 id="dash-feed" className={styles.cardTitle}>
              <MessageSquare size={20} aria-hidden="true" /> Latest from your team
            </h2>
          }
        >
          {feed.length > 0 ? (
            <ul className={styles.list}>
              {feed.map((f) => (
                <li key={f.id} className={styles.feedRow}>
                  <span className={styles.feedKind}>
                    {f.kind === 'Chat' ? (
                      <MessageSquare size={14} aria-hidden="true" />
                    ) : (
                      <FileText size={14} aria-hidden="true" />
                    )}
                    {f.kind}
                  </span>
                  <span className={styles.feedText}>
                    <strong>{f.who}</strong>: {f.text}
                  </span>
                  <span className={styles.feedTime}>{timeAgo(f.at)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className={styles.muted}>No messages or reports yet.</p>
          )}
          <Link to={paths.student.chat} className={styles.inlineLink}>
            Open the team chat
          </Link>
        </Card>
      </div>
    </div>
  );
}

function TaskRow({ task, late }: { task: Task; late: boolean }) {
  return (
    <li className={styles.taskRow}>
      <span className={styles.taskTitle}>{task.title}</span>
      <span className={styles.taskMeta}>
        {late ? (
          <Badge tone="danger">Overdue</Badge>
        ) : (
          <StatusBadge kind="task" value={task.status} />
        )}
        <span>Due {formatDate(task.dueDate)}</span>
      </span>
    </li>
  );
}

/** The ONE primary action, chosen from the project's lifecycle. */
function PrimaryAction({ project, isLeader }: { project: Project; isLeader: boolean }) {
  if (project.status === 'defended')
    return (
      <Link to={paths.student.publish()} className={buttonStyles('primary', 'lg')}>
        Publish your project
      </Link>
    );
  if (project.status === 'in_progress')
    return (
      <Link to={paths.student.tasks} className={buttonStyles('primary', 'lg')}>
        {isLeader ? 'Manage tasks' : 'Go to my tasks'}
      </Link>
    );
  return null;
}
