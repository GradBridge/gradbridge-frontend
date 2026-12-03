import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { Alert, Button, Radio, Textarea, buttonStyles } from '@/components/ui';
import { PageHeader } from '@/components/patterns';
import { AccessDeniedState, ErrorState, LoadingState } from '@/components/states';
import { EmptyState } from '@/components/ui';
import { useCompanyStatus } from '@/hooks/useCompanyStatus';
import { useToast } from '@/hooks/useToast';
import { companiesApi, eventsApi } from '@/services/api';
import { qk } from '@/services/queryKeys';
import { isAppError } from '@/types';
import { paths } from '@/routes/paths';
import styles from './JobFairs.module.css';

/** Phone-first preview opened from a project's QR code. Limited info only: no code, no report, no contact details. */
export default function QrPreview() {
  const { token = '' } = useParams();
  const qc = useQueryClient();
  const toast = useToast();
  const { isVerified, isPending: statusPending, company } = useCompanyStatus();
  const [rating, setRating] = useState(0);
  const [note, setNote] = useState('');
  const [sent, setSent] = useState(false);

  const preview = useQuery({
    queryKey: qk.events.qr(token),
    queryFn: () => eventsApi.getQrPreview(token),
    enabled: isVerified,
    retry: false,
  });
  const saved = useQuery({
    queryKey: qk.saved,
    queryFn: companiesApi.listSavedProjectIds,
    enabled: isVerified,
  });

  const interested = useMutation({
    mutationFn: () =>
      companiesApi.createContactRequest(
        preview.data!.projectId,
        `Interested after seeing the project at ${preview.data!.eventTitle}.${rating ? ` Rating: ${rating}/5.` : ''}${note.trim() ? ` Note: ${note.trim()}` : ''}`,
      ),
    onSuccess: async () => {
      setSent(true);
      await qc.invalidateQueries({ queryKey: qk.contactRequests });
      toast.success('Interest sent', 'The college will contact the team for you.');
    },
    onError: (e) =>
      toast.error(
        'Could not send your interest',
        isAppError(e) ? e.message : 'Nothing was changed.',
      ),
  });
  const shortlist = useMutation({
    mutationFn: () => companiesApi.toggleSavedProject(preview.data!.projectId),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: qk.saved });
      toast.success('Added to your shortlist');
    },
    onError: () => toast.error('Could not update your shortlist', 'Nothing was changed.'),
  });

  if (statusPending) return <LoadingState />;
  if (!isVerified)
    return (
      <AccessDeniedState
        title="Verified companies only"
        message={
          company
            ? 'Your company is not verified yet, so the preview is locked.'
            : 'Please check your verification status.'
        }
        action={
          <Link to={paths.company.verification} className={buttonStyles('primary')}>
            See verification status
          </Link>
        }
      />
    );
  if (preview.isPending) return <LoadingState />;
  if (preview.isError) {
    if (isAppError(preview.error) && preview.error.code === 'NOT_FOUND')
      return (
        <EmptyState
          headingLevel={1}
          title="QR code not recognised"
          description="Check the code and try again."
          action={
            <Link to={paths.company.jobFairs} className={buttonStyles('primary')}>
              Enter a code
            </Link>
          }
        />
      );
    return (
      <ErrorState error={preview.error} onRetry={() => void preview.refetch()} headingLevel={1} />
    );
  }
  const p = preview.data;
  if (!p.sessionActive)
    return (
      <EmptyState
        headingLevel={1}
        title="This session is not active"
        description={`${p.eventTitle} is not open right now. Ask the organisers or try again during the session.`}
      />
    );
  const alreadySaved = saved.data?.includes(p.projectId);

  return (
    <div className="page">
      <PageHeader title={p.title} description={`Preview from ${p.eventTitle}`} />
      <Alert tone="info">
        Session active. This is a limited preview: code and reports are not shown, and the college
        handles all contact.
      </Alert>
      <dl className={styles.dl}>
        <dt>Problem</dt>
        <dd>{p.problem}</dd>
        <dt>Team</dt>
        <dd>{p.teamName}</dd>
        <dt>Supervisor</dt>
        <dd>{p.doctorName}</dd>
      </dl>

      {sent ? (
        <Alert tone="success" title="Interest sent">
          The college will contact the team for you. Follow it under Applications / Requests.
        </Alert>
      ) : (
        <form
          className={styles.stack}
          onSubmit={(e) => {
            e.preventDefault();
            interested.mutate();
          }}
        >
          <fieldset className={styles.fieldset}>
            <legend>Rate this project (optional)</legend>
            <div className={styles.rating}>
              {[1, 2, 3, 4, 5].map((n) => (
                <Radio
                  key={n}
                  name="rating"
                  value={String(n)}
                  label={`${n} of 5`}
                  checked={rating === n}
                  onChange={() => setRating(n)}
                />
              ))}
            </div>
          </fieldset>
          <Textarea
            label="Note (optional)"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
          <div className={styles.actions}>
            <Button variant="primary" type="submit" loading={interested.isPending}>
              Interested
            </Button>
            <Button
              variant="secondary"
              disabled={alreadySaved}
              loading={shortlist.isPending}
              onClick={() => shortlist.mutate()}
            >
              {alreadySaved ? 'On your shortlist' : 'Add to shortlist'}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
