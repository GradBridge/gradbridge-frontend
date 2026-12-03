import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { EmptyState, buttonStyles } from '@/components/ui';
import { PageHeader } from '@/components/patterns';
import { ErrorState, LoadingState, PendingState } from '@/components/states';
import { paths } from '@/routes/paths';
import { teamsApi } from '@/services/api';
import { qk } from '@/services/queryKeys';
import type { Project, TeamDetail } from '@/types';

export interface ActiveWorkspace {
  team: TeamDetail;
  project: Project;
  isLeader: boolean;
}

/**
 * Loading / error / "no team" / "waiting for approval" states for pages that need a team.
 * Renders `children` only for a student with an active team.
 */
export function WorkspaceGate({
  title,
  whenNone,
  emptyDescription = 'Create a project, or join a team with its code, to use this page.',
  children,
}: {
  title: string;
  /** Shown instead of the "no team" message when the student has no active project (e.g. it is already published). */
  whenNone?: ReactNode;
  /** Text of the "not in a team yet" message. */
  emptyDescription?: string;
  children: (ws: ActiveWorkspace) => ReactNode;
}) {
  const q = useQuery({ queryKey: qk.workspace, queryFn: () => teamsApi.getMyWorkspace() });
  if (q.isPending) return <LoadingState variant="page" />;
  if (q.isError)
    return (
      <ErrorState
        headingLevel={1}
        error={q.error}
        onRetry={() => void q.refetch()}
        retrying={q.isRefetching}
      />
    );
  const ws = q.data;
  if (ws.membership === 'pending')
    return (
      <div className="page">
        <PageHeader title={title} />
        <PendingState title="Waiting for the leader’s approval">
          {ws.pendingTeamName ?? 'The team'} must accept your request before you can use this page.
        </PendingState>
      </div>
    );
  if (ws.membership !== 'active' || !ws.team || !ws.project)
    return whenNone ? (
      <>{whenNone}</>
    ) : (
      <div className="page">
        <PageHeader title={title} />
        <EmptyState
          title="You are not in a team yet"
          description={emptyDescription}
          action={
            <Link to={paths.student.createProject} className={buttonStyles('primary')}>
              Create a project
            </Link>
          }
        />
      </div>
    );
  return <>{children({ team: ws.team, project: ws.project, isLeader: ws.isLeader })}</>;
}
