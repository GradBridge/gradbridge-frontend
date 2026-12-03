import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button, Card, Textarea, buttonStyles } from '@/components/ui';
import { ConfirmDialog, StatusBadge } from '@/components/patterns';
import { PendingState } from '@/components/states';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { loginUrl, paths } from '@/routes/paths';
import { companiesApi } from '@/services/api';
import { qk } from '@/services/queryKeys';
import type { ContactRequestStatus, PublicProject } from '@/types';
import { S } from '@/utils/strings';
import styles from '../ProjectDetails.module.css';

const ACTIVE: ContactRequestStatus[] = ['pending', 'student_accepted', 'approved'];
const STATUS_TEXT: Record<ContactRequestStatus, string> = {
  pending: 'Waiting for the team to answer. We will notify you.',
  student_accepted: 'The team accepted. The college will review it and contact them for you.',
  approved: 'Approved. The college will contact the team for you.',
  student_declined: 'The team declined your last request.',
  declined: 'The college declined your last request.',
};

/**
 * Right column on desktop, sticky bar on mobile. Four states: verified company, unverified company,
 * visitor, and (students, doctors, admins) nothing.
 */
export function InterestCta({ project }: { project: PublicProject }) {
  const { user, role } = useAuth();
  const loc = useLocation();
  const toast = useToast();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState('');
  const verified = user?.companyStatus === 'verified';

  const requests = useQuery({
    queryKey: [...qk.contactRequests, user?.id],
    queryFn: () => companiesApi.listContactRequests(),
    enabled: role === 'company',
  });
  const mine = requests.data?.filter((r) => r.projectId === project.id) ?? [];
  const active = mine.find((r) => ACTIVE.includes(r.status));
  const last = mine[0];

  const send = useMutation({
    mutationFn: () => companiesApi.createContactRequest(project.id, message),
    onSuccess: () => {
      setMessage('');
      void qc.invalidateQueries({ queryKey: qk.contactRequests });
      toast.success(
        'Interest sent',
        'The team is asked first, then the college contacts them for you.',
      );
    },
  });

  if (role === 'student' || role === 'doctor' || role === 'admin') return null;

  return (
    <aside aria-labelledby="cta-title" className={styles.cta}>
      <Card className={styles.ctaCard}>
        <h2 id="cta-title" className={styles.ctaTitle}>
          Interested in this project?
        </h2>
        <p className={styles.ctaText}>{S.contactCollege}</p>

        {role === 'visitor' && (
          <Link
            to={loginUrl(loc.pathname + loc.search)}
            className={buttonStyles('primary', 'lg', { fullWidth: true })}
          >
            Log in to show interest
          </Link>
        )}

        {role === 'company' && !verified && (
          <div className={styles.ctaStack}>
            <Button variant="primary" size="lg" fullWidth disabled>
              I’m interested
            </Button>
            <p className={styles.ctaNote}>
              Your company must be verified by the college before you can show interest.
            </p>
            <Link
              to={paths.company.verification}
              className={buttonStyles('secondary', 'md', { fullWidth: true })}
            >
              Check verification status
            </Link>
          </div>
        )}

        {role === 'company' && verified && (
          <div className={styles.ctaStack}>
            {active ? (
              <PendingState title="Interest request sent">
                <StatusBadge kind="contact" value={active.status} /> {STATUS_TEXT[active.status]}
              </PendingState>
            ) : (
              <>
                {last && (
                  <p className={styles.ctaNote}>
                    <StatusBadge kind="contact" value={last.status} /> {STATUS_TEXT[last.status]}
                  </p>
                )}
                <Button variant="primary" size="lg" fullWidth onClick={() => setOpen(true)}>
                  I’m interested
                </Button>
              </>
            )}
          </div>
        )}
      </Card>

      <ConfirmDialog
        open={open}
        onClose={() => setOpen(false)}
        destructive={false}
        title={`Show interest in ${project.name}`}
        description={S.contactCollege}
        confirmLabel="Send interest request"
        onConfirm={async () => {
          await send.mutateAsync();
        }}
      >
        <Textarea
          label="Message to the team (optional)"
          hint="Say what you would like to explore. The college reads it first."
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />
      </ConfirmDialog>
    </aside>
  );
}
