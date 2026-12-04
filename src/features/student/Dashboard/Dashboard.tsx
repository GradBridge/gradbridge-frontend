import { useQuery } from '@tanstack/react-query';
import { QueryState } from '@/components/states';
import { useAuth } from '@/hooks/useAuth';
import { teamsApi } from '@/services/api';
import { qk } from '@/services/queryKeys';
import { NoTeamCards } from './components/NoTeamCards';
import { PendingMembership } from './components/PendingMembership';
import { ProjectDashboard } from './components/ProjectDashboard';

/** Student dashboard (WF-7): a project summary for team members, two start cards for everyone else. */
export default function Dashboard() {
  const { user } = useAuth();
  const firstName = user?.name.split(' ')[0] ?? '';
  const workspace = useQuery({ queryKey: qk.workspace, queryFn: teamsApi.getMyWorkspace });

  return (
    <QueryState query={workspace} loading="page">
      {(ws) => {
        if (ws.membership === 'active' && ws.team && ws.project)
          return (
            <ProjectDashboard
              firstName={firstName}
              userId={user?.id ?? ''}
              team={ws.team}
              project={ws.project}
              isLeader={ws.isLeader}
            />
          );
        if (ws.membership === 'pending')
          return (
            <PendingMembership firstName={firstName} teamName={ws.pendingTeamName ?? 'the team'} />
          );
        return <NoTeamCards firstName={firstName} />;
      }}
    </QueryState>
  );
}
