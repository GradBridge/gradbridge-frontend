import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, Button, Card, ProgressBar, Table, buttonStyles } from '@/components/ui';
import { ConfirmDialog, PageHeader, StatusBadge } from '@/components/patterns';
import { ErrorState, LoadingState, PendingState } from '@/components/states';
import { useToast } from '@/hooks/useToast';
import { paths } from '@/routes/paths';
import { projectsApi, tasksApi } from '@/services/api';
import { qk } from '@/services/queryKeys';
import type { Project, Task, TeamDetail } from '@/types';
import { formatDate } from '@/utils/format';
import { isOverdue, phaseProgress, progressOf } from '@/utils/progress';
import { WorkspaceGate } from './components/WorkspaceGate';
import styles from './FinalSubmission.module.css';

export default function FinalSubmission() {
  return (
    <WorkspaceGate title="Final submission">
      {(ws) => <Page team={ws.team} project={ws.project} isLeader={ws.isLeader} />}
    </WorkspaceGate>
  );
}

function Page({
  team,
  project,
  isLeader,
}: {
  team: TeamDetail;
  project: Project;
  isLeader: boolean;
}) {
  const tasks = useQuery({
    queryKey: qk.tasks(team.id),
    queryFn: () => tasksApi.listTasks(team.id),
  });
  return (
    <div className="page">
      <PageHeader
        title="Final submission"
        description={`${team.name} · ${project.name}`}
        meta={<StatusBadge kind="project" value={project.status} />}
      />
      {project.status === 'in_progress' ? (
        tasks.isPending ? (
          <LoadingState variant="table" />
        ) : tasks.isError ? (
          <ErrorState error={tasks.error} onRetry={() => void tasks.refetch()} />
        ) : (
          <Open project={project} tasks={tasks.data} isLeader={isLeader} />
        )
      ) : (
        <Done project={project} />
      )}
    </div>
  );
}

/** Before submitting: phase summary, open tasks, and (leader only) the one primary action. */
function Open({
  project,
  tasks,
  isLeader,
}: {
  project: Project;
  tasks: Task[];
  isLeader: boolean;
}) {
  const qc = useQueryClient();
  const toast = useToast();
  const [confirm, setConfirm] = useState(false);
  const rows = phaseProgress(tasks);
  const open = tasks.filter((t) => t.status !== 'done');
  const empty = tasks.length === 0;

  const submit = useMutation({
    mutationFn: () => projectsApi.submitFinal(project.id, { confirmOpenTasks: open.length > 0 }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: qk.workspace });
      void qc.invalidateQueries({ queryKey: qk.projects.all });
      toast.success('Final project submitted', 'Your supervisor and the college were notified.');
    },
  });

  return (
    <>
      {!isLeader && (
        <Alert tone="info" title="Only your team leader submits the final project">
          You can follow the summary below. Nothing here can be changed from your account.
        </Alert>
      )}

      <section aria-labelledby="phases" className={styles.section}>
        <h2 id="phases">Phase summary</h2>
        <ProgressBar value={progressOf(tasks)} label="Overall progress" />
        <Table
          caption="Progress by phase"
          rows={rows}
          rowKey={(r) => r.phase}
          columns={[
            { key: 'phase', header: 'Phase', rowHeader: true, render: (r) => r.phase },
            {
              key: 'tasks',
              header: 'Tasks done',
              render: (r) => (r.total === 0 ? 'No tasks' : `${r.done} of ${r.total}`),
            },
            {
              key: 'progress',
              header: 'Progress',
              render: (r) => (
                <span className={styles.bar}>
                  <ProgressBar value={r.percent} label={`${r.phase} progress`} />
                </span>
              ),
            },
          ]}
        />
      </section>

      {open.length > 0 && (
        <Alert
          tone="warning"
          title={`${open.length} ${open.length === 1 ? 'task is' : 'tasks are'} still open`}
        >
          <p className={styles.warnText}>
            You can still submit, but your supervisor will see these as unfinished.
          </p>
          <ul className={styles.openList}>
            {open.slice(0, 8).map((t) => (
              <li key={t.id}>
                {t.title} · {t.phase}
                {isOverdue(t) && <strong> · Overdue since {formatDate(t.dueDate)}</strong>}
              </li>
            ))}
          </ul>
          {open.length > 8 && <p className={styles.warnText}>and {open.length - 8} more.</p>}
        </Alert>
      )}

      {isLeader && (
        <Card>
          <div className={styles.action}>
            <p className={styles.actionText}>
              {empty
                ? 'Add at least one task before you can submit.'
                : 'Submitting tells your supervisor you are ready for the defense. Your project stays private.'}
            </p>
            {empty ? (
              <Link to={paths.student.tasks} className={buttonStyles('primary')}>
                Add tasks
              </Link>
            ) : (
              <Button variant="primary" size="lg" onClick={() => setConfirm(true)}>
                Submit final project
              </Button>
            )}
          </div>
        </Card>
      )}

      <ConfirmDialog
        open={confirm}
        onClose={() => setConfirm(false)}
        destructive={false}
        title="Submit the final project?"
        description={
          <>
            Your supervisor and the college are notified, and the project stays private. You cannot
            add or change tasks, or submit again, after this.
            {open.length > 0 &&
              ` ${open.length} open ${open.length === 1 ? 'task' : 'tasks'} will be sent as unfinished.`}
          </>
        }
        confirmLabel="Submit final project"
        onConfirm={async () => {
          await submit.mutateAsync();
        }}
      />
    </>
  );
}

const AFTER: Record<string, { title: string; text: string }> = {
  submitted: {
    title: 'Submitted, waiting for the defense',
    text: 'Your supervisor or the college will record the defense. You will be notified as soon as it is done.',
  },
  defended: {
    title: 'Defense recorded',
    text: 'You can now describe your project and choose who sees it.',
  },
  pending_approval: {
    title: 'Waiting for your supervisor’s approval',
    text: 'Your project was sent for publication review.',
  },
  rejected: {
    title: 'Your supervisor asked for changes',
    text: 'Fix what was asked and send the project for review again.',
  },
  published: {
    title: 'Your project is published',
    text: 'Companies and visitors can see it at the privacy level you chose.',
  },
  withdrawn: {
    title: 'Project withdrawn',
    text: 'This project is no longer shown to anyone outside your team.',
  },
};

/** Read-only status for everyone once the project left `in_progress`. */
function Done({ project }: { project: Project }) {
  const info = AFTER[project.status];
  return (
    <section aria-labelledby="status" className={styles.section}>
      <h2 id="status" className="sr-only">
        Submission status
      </h2>
      {project.status === 'submitted' ? (
        <PendingState title={info.title}>
          Submitted on{' '}
          {project.finalSubmittedAt ? formatDate(project.finalSubmittedAt) : 'an earlier date'}.{' '}
          {info.text}
        </PendingState>
      ) : (
        <Alert tone="success" title={info.title}>
          {project.finalSubmittedAt &&
            `Final project submitted on ${formatDate(project.finalSubmittedAt)}. `}
          {info.text}
        </Alert>
      )}
      <Card>
        <h3 className={styles.next}>What happens next</h3>
        <ol className={styles.steps}>
          <li>Your supervisor or the college records the defense.</li>
          <li>You describe the project and pick its privacy level.</li>
          <li>Your supervisor approves it for publication.</li>
        </ol>
        {(project.status === 'defended' || project.status === 'rejected') && (
          <Link to={paths.student.publish()} className={buttonStyles('primary')}>
            Continue to publish
          </Link>
        )}
      </Card>
    </section>
  );
}
