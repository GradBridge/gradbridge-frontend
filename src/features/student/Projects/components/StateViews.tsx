import { Link } from 'react-router-dom';
import { Hourglass, ShieldAlert } from 'lucide-react';
import { EmptyState, buttonStyles } from '@/components/ui';
import { paths } from '@/routes/paths';
import type { Workspace } from '@/types';

/** A student can only be in one active project, so both entry pages explain this and stop. */
interface BlockedProps {
  workspace: Workspace;
  action: 'create' | 'join';
}

export function AlreadyInProject({ workspace, action }: BlockedProps) {
  const what = action === 'create' ? 'create a project' : 'join another team';
  const where =
    workspace.team && workspace.project
      ? `${workspace.team.name} · ${workspace.project.name}`
      : 'a team';
  return (
    <EmptyState
      headingLevel={1}
      icon={<ShieldAlert size={28} />}
      title={`You cannot ${what} right now`}
      description={`You already have an active project (${where}). A student can only be in one project at a time.`}
      action={
        <Link to={paths.student.dashboard} className={buttonStyles('primary')}>
          Go to dashboard
        </Link>
      }
    />
  );
}

/** The student asked to join a team and waits for the leader's answer. */
export function WaitingForLeader({ teamName }: { teamName: string }) {
  return (
    <EmptyState
      headingLevel={1}
      icon={<Hourglass size={28} />}
      title="Waiting for the leader's approval"
      description={`Your request to join ${teamName} was sent. You will get a notification when the leader answers. Until then you cannot create or join another project.`}
      action={
        <Link to={paths.student.dashboard} className={buttonStyles('primary')}>
          Go to dashboard
        </Link>
      }
    />
  );
}
