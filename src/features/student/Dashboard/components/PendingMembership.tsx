import { Link } from 'react-router-dom';
import { PageHeader } from '@/components/patterns';
import { PendingState } from '@/components/states';
import { buttonStyles } from '@/components/ui';
import { paths } from '@/routes/paths';

/** The student asked to join a team and waits for the leader. */
interface Props {
  firstName: string;
  teamName: string;
}

export function PendingMembership({ firstName, teamName }: Props) {
  return (
    <div className="page">
      <PageHeader title={`Welcome, ${firstName}`} />
      <PendingState
        title="Waiting for the leader's approval"
        action={
          <Link to={paths.student.joinTeam} className={buttonStyles('secondary')}>
            See your request
          </Link>
        }
      >
        You asked to join {teamName}. You will get a notification when the leader answers.
      </PendingState>
    </div>
  );
}
