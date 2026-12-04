import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { BarChart3 } from 'lucide-react';
import { EmptyState, ProgressBar, Tabs, buttonStyles, type ProgressTone } from '@/components/ui';
import { PageHeader, StatusBadge } from '@/components/patterns';
import { QueryState } from '@/components/states';
import { useAuth } from '@/hooks/useAuth';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { paths } from '@/routes/paths';
import { tasksApi, teamsApi } from '@/services/api';
import { qk } from '@/services/queryKeys';
import type { ProgressHealth, Task, TeamDetail } from '@/types';
import { healthOf, overdueCount, phaseProgress, progressOf } from '@/utils/progress';
import { Gantt } from './components/Gantt';
import { ParticipationTab } from './components/ParticipationTab';
import { PhaseList } from './components/PhaseList';
import styles from './Progress.module.css';

type TabId = 'overview' | 'timeline' | 'participation';
const TAB_IDS: TabId[] = ['overview', 'timeline', 'participation'];
const TONE: Record<ProgressHealth, ProgressTone> = {
  on_track: 'success',
  at_risk: 'warning',
  late: 'danger',
};

/** Progress pages (view only): overview, timeline (Gantt) and participation, one tab each. */
export default function Progress({ tab }: { tab?: TabId }) {
  const params = useParams();
  const current: TabId = tab ?? TAB_IDS.find((t) => t === params.tab) ?? 'overview';
  const workspace = useQuery({ queryKey: qk.workspace, queryFn: teamsApi.getMyWorkspace });
  return (
    <QueryState query={workspace}>
      {(ws) =>
        ws.membership === 'active' && ws.team ? (
          <ProgressView team={ws.team} tab={current} />
        ) : (
          <EmptyState
            headingLevel={1}
            icon={<BarChart3 size={28} />}
            title={
              ws.membership === 'pending'
                ? "Waiting for the leader's approval"
                : 'You are not in a team yet'
            }
            description="Progress shows up here once you are an active member of a team."
            action={
              <Link to={paths.student.dashboard} className={buttonStyles('primary')}>
                Go to dashboard
              </Link>
            }
          />
        )
      }
    </QueryState>
  );
}

function ProgressView({ team, tab }: { team: TeamDetail; tab: TabId }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const phone = useMediaQuery('(max-width: 767px)');
  const tasksQ = useQuery({
    queryKey: qk.tasks(team.id),
    queryFn: () => tasksApi.listTasks(team.id),
  });
  const members = team.members.filter((m) => m.state === 'active');
  const nameOf = (id: string | null) =>
    id ? (members.find((m) => m.studentId === id)?.name ?? 'Former member') : 'Unassigned';

  return (
    <div className="page">
      <PageHeader title="Progress" description={`${team.projectName} · ${team.name}`} />
      <QueryState query={tasksQ} loading="cards">
        {(tasks) => (
          <Tabs
            label="Progress views"
            value={tab}
            onChange={(id) => navigate(paths.student.progress(id as TabId))}
            tabs={[
              {
                id: 'overview',
                label: 'Overview',
                content: <Overview tasks={tasks} team={team} nameOf={nameOf} />,
              },
              {
                id: 'timeline',
                label: 'Timeline',
                content:
                  tasks.length === 0 ? (
                    <p className={styles.muted}>No tasks yet, so there is nothing to draw.</p>
                  ) : phone ? (
                    <PhaseList tasks={tasks} nameOf={nameOf} showDates />
                  ) : (
                    <Gantt tasks={tasks} nameOf={nameOf} />
                  ),
              },
              {
                id: 'participation',
                label: 'Participation',
                content: <ParticipationTab teamId={team.id} currentUserId={user?.id ?? ''} />,
              },
            ]}
          />
        )}
      </QueryState>
    </div>
  );
}

function Overview({
  tasks,
  team,
  nameOf,
}: {
  tasks: Task[];
  team: TeamDetail;
  nameOf: (id: string | null) => string;
}) {
  const now = new Date();
  const progress = progressOf(tasks);
  const health = healthOf(tasks, team, now);
  const overdue = overdueCount(tasks, now);
  const done = tasks.filter((t) => t.status === 'done').length;
  const phases = phaseProgress(tasks);
  const current =
    phases.find((p) => p.total > 0 && p.percent < 100)?.phase ?? phases[phases.length - 1].phase;
  return (
    <div className={styles.stack}>
      <div className={styles.summary}>
        <StatusBadge kind="health" value={health} />
        <span>Current phase: {current}</span>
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
        valueText={`${progress}% (${done} of ${tasks.length} tasks done)`}
      />
      <PhaseList tasks={tasks} nameOf={nameOf} />
    </div>
  );
}
