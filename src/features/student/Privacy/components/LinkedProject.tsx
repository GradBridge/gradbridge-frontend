import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { EmptyState, buttonStyles } from '@/components/ui';
import { PageHeader } from '@/components/patterns';
import { ErrorState, LoadingState } from '@/components/states';
import { useAuth } from '@/hooks/useAuth';
import { paths } from '@/routes/paths';
import { notificationsApi, projectsApi, teamsApi } from '@/services/api';
import { qk } from '@/services/queryKeys';
import { Manager } from './Manager';

/**
 * Published and withdrawn projects are no longer part of the "active workspace", so the page finds
 * them another way: `?project=<id>` (set after a withdrawal), or the link in the "Your project is
 * published" notification. Remove this once the workspace endpoint also returns the latest finished project.
 */
export function LinkedProject() {
  const { user } = useAuth();
  const [params] = useSearchParams();
  const fromParam = params.get('project');
  const notes = useQuery({
    queryKey: qk.notifications.all,
    queryFn: () => notificationsApi.listNotifications(),
    enabled: !fromParam,
  });
  const fromNote = [...(notes.data ?? [])]
    .filter((n) => n.title === 'Your project is published' && /^\/projects\/[^/]+$/.test(n.link))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0]
    ?.link.split('/')[2];
  const id = fromParam ?? fromNote;

  const project = useQuery({
    queryKey: qk.projects.record(id ?? ''),
    queryFn: () => projectsApi.getProjectRecord(id!),
    enabled: !!id,
  });
  const team = useQuery({
    queryKey: qk.team(project.data?.teamId ?? ''),
    queryFn: () => teamsApi.getTeam(project.data!.teamId),
    enabled: !!project.data,
  });

  const loading =
    (!fromParam && notes.isPending) || (!!id && (project.isPending || team.isPending));
  if (loading) return <LoadingState variant="page" />;
  const err = project.error ?? team.error;
  if (err)
    return (
      <ErrorState
        headingLevel={1}
        error={err}
        onRetry={() => {
          void project.refetch();
          void team.refetch();
        }}
      />
    );
  if (!project.data || !team.data)
    return (
      <div className="page">
        <PageHeader title="Privacy settings" />
        <EmptyState
          title="No project to manage"
          description="Privacy settings open after your defense. You have no finished project yet."
          action={
            <Link to={paths.student.createProject} className={buttonStyles('primary')}>
              Create a project
            </Link>
          }
        />
      </div>
    );
  const isLeader = team.data.members.some(
    (m) => m.studentId === user?.id && m.isLeader && m.state === 'active',
  );
  return <Manager team={team.data} project={project.data} isLeader={isLeader} />;
}
