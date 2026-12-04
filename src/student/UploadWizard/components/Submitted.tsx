import { Card } from '@/components/ui';
import { PendingState } from '@/components/states';
import type { Project, TeamDetail } from '@/types';
import { formatDate } from '@/utils/format';
import { Summary } from './StepReview';
import styles from '../UploadWizard.module.css';

/** Read-only confirmation once the project waits for the supervisor's approval. */
export function Submitted({ team, project }: { team: TeamDetail; project: Project }) {
  return (
    <div className={styles.stack}>
      <PendingState title="Waiting for your supervisor’s approval">
        {team.supervisorName} was notified
        {project.review?.consentAt ? ` on ${formatDate(project.review.consentAt)}` : ''}. You will
        get a notification when the decision is made. Nothing can be changed while it is under
        review.
      </PendingState>
      <Card header={<h2 className={styles.h2}>What you sent</h2>}>
        <Summary
          data={{
            problem: project.problem,
            solution: project.solution,
            results: project.results,
            technologies: project.technologies,
            field: project.field,
            readiness: project.readiness,
            evidence: project.evidence,
            privacy: project.privacy,
          }}
        />
      </Card>
    </div>
  );
}
