import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Alert, buttonStyles } from '@/components/ui';
import { PageHeader } from '@/components/patterns';
import { LoadingState, PendingState } from '@/components/states';
import { paths } from '@/routes/paths';
import { projectsApi } from '@/services/api';
import { qk } from '@/services/queryKeys';
import type { Project, TeamDetail } from '@/types';
import { Submitted } from './components/Submitted';
import { Wizard } from './components/Wizard';
import { WorkspaceGate } from './components/WorkspaceGate';
import styles from './UploadWizard.module.css';

const TITLE = 'Publish your project';

export default function UploadWizard() {
  return (
    <WorkspaceGate
      title={TITLE}
      emptyDescription="You have no project to publish yet. If your project is already published, manage who sees it in Privacy settings."
    >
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
  const s = project.status;
  const defense = useQuery({
    queryKey: qk.projects.defense(project.id),
    queryFn: () => projectsApi.getDefenseResult(project.id),
    enabled: s === 'defended',
  });

  let body;
  if (s === 'in_progress')
    body = (
      <Alert tone="info" title="Publishing opens after your defense">
        <p className={styles.p}>
          Submit your final project first. Your supervisor records the defense, then this page
          opens.
        </p>
        <Link to={paths.student.finalSubmission} className={buttonStyles('primary')}>
          Go to final submission
        </Link>
      </Alert>
    );
  else if (s === 'submitted')
    body = (
      <PendingState title="Waiting for the defense">
        Your final project was submitted. Publishing opens as soon as the defense is recorded.
      </PendingState>
    );
  else if (s === 'pending_approval') body = <Submitted team={team} project={project} />;
  else if (s === 'defended' || s === 'rejected') {
    if (!isLeader)
      body = (
        <Alert tone="info" title="Only your team leader can publish">
          Ask your leader to fill in the publishing steps. You will be notified of the decision.
        </Alert>
      );
    else if (s === 'defended' && defense.isPending) body = <LoadingState variant="page" />;
    else if (s === 'defended' && defense.data?.result === 'failed')
      body = (
        <Alert tone="warning" title="Publishing is not available">
          Publishing is not available after a failed defense. Talk to {team.supervisorName} about
          the next step.
        </Alert>
      );
    else
      body = (
        <>
          {s === 'rejected' && (
            <Alert tone="warning" title={`${team.supervisorName} asked for changes`}>
              {project.review?.reason ?? 'Review the steps below, then send the project again.'}
            </Alert>
          )}
          <Wizard team={team} project={project} />
        </>
      );
  } else
    body = (
      <Alert tone="info" title="Nothing to publish here">
        This project is no longer in the publishing steps.
      </Alert>
    );

  return (
    <div className="page">
      <PageHeader
        title={TITLE}
        description={`${team.name} · ${project.name}. Four short steps, and you can save a draft at any time.`}
      />
      {body}
    </div>
  );
}
