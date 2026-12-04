import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ListChecks, Hourglass } from 'lucide-react';
import { Button, EmptyState, ProgressBar, SegmentedControl, buttonStyles } from '@/components/ui';
import { PageHeader } from '@/components/patterns';
import { QueryState } from '@/components/states';
import { useAuth } from '@/hooks/useAuth';
import { paths } from '@/routes/paths';
import { tasksApi, teamsApi } from '@/services/api';
import { qk } from '@/services/queryKeys';
import type { Task, TeamDetail, Workspace } from '@/types';
import { progressOf } from '@/utils/progress';
import { NewTaskSheet } from './components/NewTaskSheet';
import { TaskBoard, TaskList } from './components/TaskViews';
import { UpdateTaskSheet } from './components/UpdateTaskSheet';
import styles from './Tasks.module.css';

/** Tasks: a board and a list of the same data. Leader adds tasks; the assignee updates theirs. */
export default function Tasks() {
  const workspace = useQuery({ queryKey: qk.workspace, queryFn: teamsApi.getMyWorkspace });
  return (
    <QueryState query={workspace}>
      {(ws) =>
        ws.membership === 'active' && ws.team ? (
          <TasksView team={ws.team} isLeader={ws.isLeader} />
        ) : (
          <NoTeam ws={ws} />
        )
      }
    </QueryState>
  );
}

function NoTeam({ ws }: { ws: Workspace }) {
  const pending = ws.membership === 'pending';
  return (
    <EmptyState
      headingLevel={1}
      icon={pending ? <Hourglass size={28} /> : <ListChecks size={28} />}
      title={pending ? "Waiting for the leader's approval" : 'You are not in a team yet'}
      description={
        pending
          ? 'Tasks open as soon as the leader accepts your request.'
          : 'Create a project or join one with a code to see your tasks here.'
      }
      action={
        <Link to={paths.student.dashboard} className={buttonStyles('primary')}>
          Go to dashboard
        </Link>
      }
    />
  );
}

function TasksView({ team, isLeader }: { team: TeamDetail; isLeader: boolean }) {
  const { user } = useAuth();
  const userId = user?.id ?? '';
  const tasksQ = useQuery({
    queryKey: qk.tasks(team.id),
    queryFn: () => tasksApi.listTasks(team.id),
  });
  const [view, setView] = useState('board');
  const [scope, setScope] = useState('all');
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);

  const members = team.members.filter((m) => m.state === 'active');
  const nameOf = (id: string | null) =>
    id ? (members.find((m) => m.studentId === id)?.name ?? 'Former member') : 'Unassigned';

  return (
    <QueryState query={tasksQ} loading="page">
      {(all) => {
        const shown = scope === 'mine' ? all.filter((t) => t.assigneeId === userId) : all;
        const done = all.filter((t) => t.status === 'done').length;
        const progress = progressOf(all);
        const newTask = isLeader && (
          <Button variant="primary" size="lg" onClick={() => setCreating(true)}>
            New task
          </Button>
        );
        return (
          <div className="page">
            <PageHeader
              title="Tasks"
              description={`${team.projectName} · ${done} of ${all.length} tasks done`}
              action={all.length > 0 ? newTask : undefined}
            />
            {all.length === 0 ? (
              <EmptyState
                icon={<ListChecks size={28} />}
                title="No tasks yet"
                description={
                  isLeader
                    ? 'Break the project into tasks and give each one an owner and a due date.'
                    : 'Your team leader has not added tasks yet. They will show up here.'
                }
                action={newTask || undefined}
              />
            ) : (
              <>
                <ProgressBar
                  label="Project progress"
                  value={progress}
                  valueText={`${progress}% (${done} of ${all.length} tasks done)`}
                />
                <div className={styles.toolbar}>
                  <SegmentedControl
                    label="View"
                    value={view}
                    onChange={setView}
                    options={[
                      { value: 'board', label: 'Board' },
                      { value: 'list', label: 'List' },
                    ]}
                  />
                  <SegmentedControl
                    label="Show"
                    value={scope}
                    onChange={setScope}
                    options={[
                      { value: 'all', label: 'All tasks' },
                      { value: 'mine', label: 'My tasks' },
                    ]}
                  />
                </div>
                {view === 'board' ? (
                  <TaskBoard
                    tasks={shown}
                    nameOf={nameOf}
                    userId={userId}
                    isLeader={isLeader}
                    onUpdate={setEditing}
                  />
                ) : (
                  <TaskList
                    tasks={shown}
                    nameOf={nameOf}
                    userId={userId}
                    isLeader={isLeader}
                    onUpdate={setEditing}
                  />
                )}
              </>
            )}
            {creating && (
              <NewTaskSheet teamId={team.id} members={members} onClose={() => setCreating(false)} />
            )}
            {editing && <UpdateTaskSheet task={editing} onClose={() => setEditing(null)} />}
          </div>
        );
      }}
    </QueryState>
  );
}
