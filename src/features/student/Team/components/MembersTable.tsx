import { Crown, Trash2 } from 'lucide-react';
import { Avatar, Badge, Dropdown, Table, type Column } from '@/components/ui';
import type { TeamMemberView } from '@/types';
import { formatDate } from '@/utils/format';
import styles from '../Team.module.css';

interface Props {
  members: TeamMemberView[];
  currentUserId: string;
  /** Leader view adds the open-task count column. */
  showTasks: boolean;
  openTasksOf: (m: TeamMemberView) => number;
  /** Passing these makes the "…" menu appear; non-leaders get neither, so nothing is rendered. */
  onMakeLeader?: (m: TeamMemberView) => void;
  onRemove?: (m: TeamMemberView) => void;
}

/** Active members. Contact details are not shown: the team talks in the chat. */
export function MembersTable({
  members,
  currentUserId,
  showTasks,
  openTasksOf,
  onMakeLeader,
  onRemove,
}: Props) {
  const columns: Column<TeamMemberView>[] = [
    {
      key: 'name',
      header: 'Name',
      rowHeader: true,
      render: (m) => (
        <span className={styles.person}>
          <Avatar name={m.name} size="sm" decorative />
          <span>
            {m.name}
            {m.studentId === currentUserId && <span className={styles.you}> (you)</span>}
          </span>
        </span>
      ),
    },
    {
      key: 'role',
      header: 'Role',
      render: (m) =>
        m.isLeader ? <Badge tone="info">Leader</Badge> : <Badge tone="neutral">Member</Badge>,
    },
    { key: 'joined', header: 'Joined', render: (m) => formatDate(m.joinedAt) },
    ...(showTasks
      ? [
          {
            key: 'tasks',
            header: 'Open tasks',
            render: (m: TeamMemberView) => openTasksOf(m),
          } satisfies Column<TeamMemberView>,
        ]
      : []),
  ];

  const canManage = !!onMakeLeader && !!onRemove;

  return (
    <Table
      caption="Team members"
      columns={columns}
      rows={members}
      rowKey={(m) => m.id}
      actionsHeader="Member actions"
      rowActions={
        canManage
          ? (m) =>
              m.isLeader ? null : (
                <Dropdown
                  label={`Actions for ${m.name}`}
                  items={[
                    {
                      id: 'leader',
                      label: 'Make leader',
                      icon: <Crown size={18} aria-hidden="true" />,
                      onSelect: () => onMakeLeader(m),
                    },
                    {
                      id: 'remove',
                      label: 'Remove from team',
                      icon: <Trash2 size={18} aria-hidden="true" />,
                      danger: true,
                      onSelect: () => onRemove(m),
                    },
                  ]}
                />
              )
          : undefined
      }
    />
  );
}
