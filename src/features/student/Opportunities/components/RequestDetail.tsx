import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, Button, Card } from '@/components/ui';
import { ConfirmDialog, StatusBadge } from '@/components/patterns';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { companiesApi, projectsApi, teamsApi } from '@/services/api';
import { qk } from '@/services/queryKeys';
import { isAppError, type ContactRequestView } from '@/types';
import { formatDate } from '@/utils/format';
import { S } from '@/utils/strings';
import styles from '../Opportunities.module.css';

export function answerText(r: ContactRequestView): string {
  const at = (iso?: string) => (iso ? ` on ${formatDate(iso)}` : '');
  switch (r.status) {
    case 'pending':
      return 'Waiting for your answer.';
    case 'student_accepted':
      return `You accepted${at(r.studentRespondedAt)}. Your answer was sent to the college, which decides next.`;
    case 'student_declined':
      return `You declined${at(r.studentRespondedAt)}. Your answer was recorded for the college.`;
    case 'approved':
      return `The college approved this request${at(r.decidedAt)} and will arrange the contact for your team.`;
    case 'declined':
      return `The college declined this request${at(r.decidedAt)}.`;
  }
}

/** Short status for list rows (always text, never colour alone). */
export const answerShort = (r: ContactRequestView) =>
  ({
    pending: 'Needs your answer',
    student_accepted: 'Sent to college',
    student_declined: 'Declined',
    approved: 'Approved',
    declined: 'College declined',
  })[r.status];

export function RequestDetail({ request: r }: { request: ContactRequestView }) {
  const qc = useQueryClient();
  const toast = useToast();
  const { user } = useAuth();
  const [declining, setDeclining] = useState(false);

  // Published projects are not in the active workspace, so leadership comes from the team itself.
  const project = useQuery({
    queryKey: qk.projects.record(r.projectId),
    queryFn: () => projectsApi.getProjectRecord(r.projectId),
  });
  const team = useQuery({
    queryKey: qk.team(project.data?.teamId ?? ''),
    queryFn: () => teamsApi.getTeam(project.data!.teamId),
    enabled: !!project.data,
  });
  const isLeader = !!team.data?.members.some(
    (m) => m.studentId === user?.id && m.isLeader && m.state === 'active',
  );

  const answer = useMutation({
    mutationFn: (accept: boolean) => companiesApi.respondContactRequest(r.id, accept),
    onSuccess: (next) => {
      void qc.invalidateQueries({ queryKey: qk.contactRequests });
      toast.success(
        next.status === 'student_accepted' ? 'Answer sent to the college' : 'Answer recorded',
        next.status === 'student_accepted'
          ? 'The college decides next. You will be notified.'
          : 'The company will not hear from your team.',
      );
    },
  });

  return (
    <Card>
      <div className={styles.detail}>
        <div>
          <h2 className={styles.title}>{r.companyName}</h2>
          <p className="caption">
            {r.companyVerified ? 'Verified company' : 'Company not verified'} · received{' '}
            {formatDate(r.createdAt)}
          </p>
        </div>
        <dl className={styles.dl}>
          <dt>About your project</dt>
          <dd>
            {r.projectName} <span className="caption">({r.teamName})</span>
          </dd>
          <dt>Status</dt>
          <dd>
            <StatusBadge kind="contact" value={r.status} />
          </dd>
        </dl>
        <section aria-labelledby="msg">
          <h3 id="msg" className={styles.h3}>
            Their message
          </h3>
          <p className={styles.message}>{r.message}</p>
        </section>

        {r.status === 'pending' ? (
          isLeader ? (
            <div className={styles.actions}>
              <p className="caption">{S.contactCollege}</p>
              <div className={styles.buttons}>
                <Button
                  variant="primary"
                  loading={answer.isPending}
                  onClick={() => answer.mutate(true)}
                >
                  Accept contact
                </Button>
                <Button
                  variant="secondary"
                  disabled={answer.isPending}
                  onClick={() => setDeclining(true)}
                >
                  Decline
                </Button>
              </div>
            </div>
          ) : team.isPending || project.isPending ? (
            <p className="caption">Checking who can answer…</p>
          ) : (
            <Alert tone="info" title="Only your team leader can answer">
              The leader’s answer is sent to the college. You will see it here.
            </Alert>
          )
        ) : (
          <Alert
            tone={r.status === 'declined' || r.status === 'student_declined' ? 'info' : 'success'}
            title="Answer recorded"
          >
            {answerText(r)}
          </Alert>
        )}
        {answer.isError && (
          <Alert tone="error" title="Answer not sent">
            {isAppError(answer.error) ? answer.error.message : 'Something went wrong.'} Nothing was
            changed.
          </Alert>
        )}
      </div>

      <ConfirmDialog
        open={declining}
        onClose={() => setDeclining(false)}
        title={`Decline the request from ${r.companyName}?`}
        description="Your answer is recorded and the company is not introduced to your team. You cannot change it afterwards."
        confirmLabel="Decline request"
        onConfirm={async () => {
          await answer.mutateAsync(false);
        }}
      />
    </Card>
  );
}
