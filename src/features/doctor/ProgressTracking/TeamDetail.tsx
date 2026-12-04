import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import {
  Alert,
  EmptyState,
  ProgressBar,
  Table,
  Tabs,
  buttonStyles,
  type Column,
} from '@/components/ui';
import { PageHeader, StatusBadge } from '@/components/patterns';
import { AccessDeniedState, ErrorState, LoadingState } from '@/components/states';
import { communicationApi, doctorApi, reportsApi, tasksApi, teamsApi } from '@/services/api';
import { qk } from '@/services/queryKeys';
import { isAppError, PHASES, type ParticipationRow, type Task, type TeamSummary } from '@/types';
import { formatDate } from '@/utils/format';
import { phaseProgress } from '@/utils/progress';
import { paths } from '@/routes/paths';
import { HEALTH_TONE } from './health';
import styles from './ProgressTracking.module.css';

function Overview({ s }: { s: TeamSummary }) {
  return (
    <div className={styles.stack}>
      <ProgressBar value={s.progress} label="Overall progress" tone={HEALTH_TONE[s.health]} />
      <p>
        Health: <StatusBadge kind="health" value={s.health} /> · {s.overdue} overdue{' '}
        {s.overdue === 1 ? 'task' : 'tasks'} · current phase {s.currentPhase}
      </p>
      <p className="caption">
        {s.memberCount} members · last report{' '}
        {s.lastReportAt ? formatDate(s.lastReportAt) : 'none yet'}
      </p>
    </div>
  );
}

function Phases({ tasks }: { tasks: Task[] }) {
  const rows = phaseProgress(tasks);
  return (
    <ul className={styles.phases}>
      {PHASES.map((p) => {
        const r = rows.find((x) => x.phase === p)!;
        return (
          <li key={p}>
            <ProgressBar
              value={r.percent}
              label={`${p} phase`}
              valueText={`${r.percent}% (${r.done} of ${r.total} tasks)`}
            />
          </li>
        );
      })}
    </ul>
  );
}

const taskColumns: Column<Task>[] = [
  { key: 'title', header: 'Task', mobileLabel: 'Task', rowHeader: true, render: (t) => t.title },
  { key: 'phase', header: 'Phase', mobileLabel: 'Phase', render: (t) => t.phase },
  { key: 'due', header: 'Due', mobileLabel: 'Due', render: (t) => formatDate(t.dueDate) },
  {
    key: 'status',
    header: 'Status',
    mobileLabel: 'Status',
    render: (t) => (
      <StatusBadge kind="task" value={t.status === 'done' && t.isLate ? 'done_late' : t.status} />
    ),
  },
];

function Participation({ rows }: { rows: ParticipationRow[] }) {
  const fair = rows.length ? Math.round(100 / rows.length) : 0;
  const low = rows.filter((r) => r.percent <= fair * 0.7);
  return (
    <div className={styles.stack}>
      {low.map((r) => (
        <Alert key={r.studentId} tone="warning" title={`${r.name} is far below an equal share`}>
          {r.percent}% vs an equal {fair}%.
        </Alert>
      ))}
      <ul className={styles.phases}>
        {rows.map((r) => (
          <li key={r.studentId}>
            <ProgressBar value={r.percent} label={`${r.name} participation`} />
            <p className="caption">
              {r.tasksDone} tasks done · {r.explainedSubmissions} explained submissions ·{' '}
              {r.messages} messages
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function TeamDetail() {
  const { teamId = '' } = useParams();
  const summary = useQuery({
    queryKey: qk.summary(teamId),
    queryFn: () => doctorApi.getTeamSummary(teamId),
  });
  const tasks = useQuery({
    queryKey: qk.tasks(teamId),
    queryFn: () => tasksApi.listTasks(teamId),
    enabled: summary.isSuccess,
  });
  const questions = useQuery({
    queryKey: qk.questions(teamId),
    queryFn: () => communicationApi.listQuestions(teamId),
    enabled: summary.isSuccess,
  });
  const part = useQuery({
    queryKey: qk.participation(teamId),
    queryFn: () => reportsApi.getParticipation(teamId),
    enabled: summary.isSuccess,
  });
  // keep the team query warm for the header (members)
  useQuery({
    queryKey: qk.team(teamId),
    queryFn: () => teamsApi.getTeam(teamId),
    enabled: summary.isSuccess,
  });

  if (summary.isPending) return <LoadingState />;
  if (summary.isError) {
    if (
      isAppError(summary.error) &&
      (summary.error.code === 'FORBIDDEN' || summary.error.code === 'NOT_FOUND')
    )
      return (
        <AccessDeniedState
          title="This team is not one of yours"
          message="You can only follow teams you supervise."
          action={
            <Link to={paths.doctor.projects} className={buttonStyles('primary')}>
              Back to assigned projects
            </Link>
          }
        />
      );
    return <ErrorState error={summary.error} onRetry={() => void summary.refetch()} />;
  }
  const s = summary.data;

  const panel = <T,>(
    q: { isPending: boolean; isError: boolean; data?: T; refetch: () => unknown; error: unknown },
    render: (d: T) => JSX.Element,
  ) =>
    q.isPending ? (
      <LoadingState variant="list" />
    ) : q.isError ? (
      <ErrorState error={q.error} onRetry={() => void q.refetch()} />
    ) : (
      render(q.data as T)
    );

  return (
    <div className="page">
      <Link to={paths.doctor.projects} className={buttonStyles('tertiary')}>
        <ArrowLeft size={18} aria-hidden="true" /> Assigned projects
      </Link>
      <PageHeader
        title={`${s.teamName} · ${s.projectName}`}
        meta={<StatusBadge kind="health" value={s.health} />}
        description="Read-only view of the team's work."
      />
      <Tabs
        label="Team sections"
        defaultValue="overview"
        tabs={[
          { id: 'overview', label: 'Overview', content: <Overview s={s} /> },
          { id: 'phases', label: 'Phases', content: panel(tasks, (d) => <Phases tasks={d} />) },
          {
            id: 'tasks',
            label: 'Tasks',
            content: panel(tasks, (d) => (
              <Table
                caption="Team tasks"
                columns={taskColumns}
                rows={d}
                rowKey={(t) => t.id}
                empty={
                  <EmptyState title="No tasks yet" description="The team has not added tasks." />
                }
              />
            )),
          },
          {
            id: 'questions',
            label: 'Questions',
            content: panel(questions, (d) =>
              d.length === 0 ? (
                <EmptyState
                  title="No questions"
                  description="The team has not asked anything yet."
                />
              ) : (
                <ul className={styles.stack}>
                  {d.map((q) => (
                    <li key={q.id}>
                      <strong>{q.title}</strong>{' '}
                      <span className="caption">
                        {q.authorName} · {q.status === 'answered' ? 'Answered' : 'Open'}
                      </span>
                      <p>{q.body}</p>
                      {q.answers.map((a) => (
                        <p key={a.id} className="caption">
                          {a.authorName}: {a.body}
                        </p>
                      ))}
                    </li>
                  ))}
                </ul>
              ),
            ),
          },
          {
            id: 'participation',
            label: 'Participation',
            content: panel(part, (d) => <Participation rows={d} />),
          },
        ]}
      />
    </div>
  );
}
