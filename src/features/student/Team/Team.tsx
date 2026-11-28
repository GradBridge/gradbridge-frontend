import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Hourglass, Users } from 'lucide-react';
import { EmptyState, buttonStyles } from '@/components/ui';
import { ConfirmDialog, PageHeader } from '@/components/patterns';
import { QueryState } from '@/components/states';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { paths } from '@/routes/paths';
import { tasksApi, teamsApi } from '@/services/api';
import { qk } from '@/services/queryKeys';
import type { TeamDetail, TeamMemberView, Workspace } from '@/types';
import { JoinCodePanel } from './components/JoinCodePanel';
import { MembersTable } from './components/MembersTable';
import { PendingRequests } from './components/PendingRequests';
import styles from './Team.module.css';

type DialogState =
  | { kind: 'reject' | 'remove' | 'leader'; member: TeamMemberView }
  | { kind: 'renew' }
  | null;

/** Team page: the leader manages the join code, requests and members; other members only read. */
export default function Team() {
  const workspace = useQuery({ queryKey: qk.workspace, queryFn: teamsApi.getMyWorkspace });
  return (
    <QueryState query={workspace}>
      {(ws) =>
        ws.membership === 'active' && ws.team ? (
          <TeamView team={ws.team} isLeader={ws.isLeader} />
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
      icon={pending ? <Hourglass size={28} /> : <Users size={28} />}
      title={pending ? "Waiting for the leader's approval" : 'You are not in a team yet'}
      description={
        pending
          ? `Your request to join ${ws.pendingTeamName ?? 'the team'} was sent. The team page opens as soon as the leader accepts.`
          : 'Create a project or join one with a code to see your team here.'
      }
      action={
        <Link to={paths.student.dashboard} className={buttonStyles('primary')}>
          Go to dashboard
        </Link>
      }
    />
  );
}

function TeamView({ team, isLeader }: { team: TeamDetail; isLeader: boolean }) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const toast = useToast();
  const [dialog, setDialog] = useState<DialogState>(null);

  // Open task counts are only needed to explain what removing a member does.
  const tasks = useQuery({
    queryKey: qk.tasks(team.id),
    queryFn: () => tasksApi.listTasks(team.id),
    enabled: isLeader,
  });

  const active = team.members.filter((m) => m.state === 'active');
  const pending = team.members.filter((m) => m.state === 'pending');
  const openTasksOf = (m: TeamMemberView) =>
    (tasks.data ?? []).filter((t) => t.assigneeId === m.studentId && t.status !== 'done').length;

  const refresh = () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: qk.workspace }),
      qc.invalidateQueries({ queryKey: qk.team(team.id) }),
      qc.invalidateQueries({ queryKey: qk.tasks(team.id) }),
    ]);

  const decide = useMutation({
    mutationFn: (v: { member: TeamMemberView; accept: boolean }) =>
      teamsApi.decideJoinRequest(v.member.id, v.accept),
    onSuccess: async (_team, v) => {
      await refresh();
      if (v.accept)
        toast.success(`${v.member.name} joined the team`, 'They can now see the team workspace.');
      else toast.success('Request rejected', `${v.member.name} was told it was declined.`);
    },
    onError: (e) => toast.error('The request was not changed', messageOf(e)),
  });
  const remove = useMutation({
    mutationFn: (m: TeamMemberView) => teamsApi.removeMember(m.id),
    onSuccess: async (_t, m) => {
      await refresh();
      toast.success(`${m.name} was removed`, 'Their open tasks are now unassigned.');
    },
  });
  const makeLeader = useMutation({
    mutationFn: (m: TeamMemberView) => teamsApi.makeLeader(m.id),
    onSuccess: async (_t, m) => {
      await refresh();
      toast.success(`${m.name} is now the team leader`);
    },
  });
  const renew = useMutation({
    mutationFn: () => teamsApi.renewJoinCode(team.id),
    onSuccess: async () => {
      await refresh();
      toast.success('New join code created', 'The old code no longer works.');
    },
  });
  const setDisabled = useMutation({
    mutationFn: (disabled: boolean) => teamsApi.setJoinCodeDisabled(team.id, disabled),
    onSuccess: async (_c, disabled) => {
      await refresh();
      toast.success(disabled ? 'Join code turned off' : 'Join code turned on');
    },
    onError: (e) => toast.error('The join code was not changed', messageOf(e)),
  });

  const closeDialog = () => setDialog(null);

  return (
    <div className="page">
      <PageHeader
        title="Team"
        description={`${team.name} · ${team.projectName} · Supervisor: ${team.supervisorName}`}
        meta={isLeader ? <span>You are the team leader.</span> : undefined}
      />

      {isLeader && (
        <>
          <JoinCodePanel
            joinCode={team.joinCode}
            memberCount={active.length}
            busy={setDisabled.isPending}
            onToggle={(disabled) => setDisabled.mutate(disabled)}
            onRenew={() => setDialog({ kind: 'renew' })}
          />
          <PendingRequests
            requests={pending}
            busy={decide.isPending}
            onAccept={(member) => decide.mutate({ member, accept: true })}
            onReject={(member) => setDialog({ kind: 'reject', member })}
          />
        </>
      )}

      <section aria-labelledby="members-title" className={styles.section}>
        <h2 id="members-title" className={styles.h2}>
          Members ({active.length})
        </h2>
        <MembersTable
          members={active}
          currentUserId={user?.id ?? ''}
          showTasks={isLeader}
          openTasksOf={openTasksOf}
          onMakeLeader={isLeader ? (member) => setDialog({ kind: 'leader', member }) : undefined}
          onRemove={isLeader ? (member) => setDialog({ kind: 'remove', member }) : undefined}
        />
        {!isLeader && (
          <p className="caption">
            Only the team leader can change the team. Ask them if something is wrong.
          </p>
        )}
      </section>

      <ConfirmDialog
        open={dialog?.kind === 'reject'}
        onClose={closeDialog}
        title={`Reject ${dialog?.kind === 'reject' ? dialog.member.name : ''}'s request?`}
        description="They will be told the request was declined and can ask another team."
        confirmLabel="Reject request"
        onConfirm={() =>
          dialog?.kind === 'reject'
            ? decide.mutateAsync({ member: dialog.member, accept: false }).then(() => undefined)
            : undefined
        }
      />
      <ConfirmDialog
        open={dialog?.kind === 'remove'}
        onClose={closeDialog}
        title={`Remove ${dialog?.kind === 'remove' ? dialog.member.name : ''} from the team?`}
        description={
          dialog?.kind === 'remove'
            ? `${dialog.member.name} loses access to the team workspace. ${taskSentence(openTasksOf(dialog.member))}`
            : undefined
        }
        confirmLabel="Remove member"
        onConfirm={() =>
          dialog?.kind === 'remove'
            ? remove.mutateAsync(dialog.member).then(() => undefined)
            : undefined
        }
      />
      <ConfirmDialog
        open={dialog?.kind === 'leader'}
        onClose={closeDialog}
        title={`Make ${dialog?.kind === 'leader' ? dialog.member.name : ''} the team leader?`}
        description="You will no longer be able to add tasks, answer join requests, send weekly reports or manage the join code. A team has exactly one leader."
        confirmLabel="Make leader"
        destructive={false}
        onConfirm={() =>
          dialog?.kind === 'leader'
            ? makeLeader.mutateAsync(dialog.member).then(() => undefined)
            : undefined
        }
      />
      <ConfirmDialog
        open={dialog?.kind === 'renew'}
        onClose={closeDialog}
        title="Renew the join code?"
        description="The current code stops working right away. Share the new code with anyone who has not joined yet."
        confirmLabel="Renew code"
        destructive={false}
        onConfirm={() => renew.mutateAsync().then(() => undefined)}
      />
    </div>
  );
}

function taskSentence(n: number): string {
  if (n === 0) return 'They have no open tasks.';
  return `Their ${n} open task${n === 1 ? '' : 's'} will become unassigned.`;
}

function messageOf(e: unknown): string {
  return e instanceof Error ? e.message : 'Something went wrong. Nothing was changed.';
}
