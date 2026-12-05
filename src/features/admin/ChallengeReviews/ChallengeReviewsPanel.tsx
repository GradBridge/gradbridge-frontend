import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Lightbulb } from 'lucide-react';
import { Alert, Button, Card, Checkbox, EmptyState, Textarea } from '@/components/ui';
import { ConfirmDialog, DataList, MasterDetail, StatusBadge } from '@/components/patterns';
import { ErrorState, LoadingState } from '@/components/states';
import { useToast } from '@/hooks/useToast';
import { challengesApi } from '@/services/api';
import type { ChallengeView } from '@/services/api/challenges';
import { qk } from '@/services/queryKeys';
import { formatDate } from '@/utils/format';
import { isAppError } from '@/types';
import styles from './ChallengeReviews.module.css';

/** The two things the college checks before a challenge is shown to students. */
const CHECKS = [
  'It describes a genuine problem that students can work on.',
  'It is not a hiring advertisement.',
] as const;

export function ChallengeReviewsPanel() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const result = useQuery({
    queryKey: qk.challenges.mine,
    queryFn: () => challengesApi.listMyChallenges(),
  });

  // Challenges waiting for review come first.
  const items = useMemo(
    () =>
      [...(result.data ?? [])].sort(
        (a, b) =>
          Number(b.status === 'pending_review') - Number(a.status === 'pending_review') ||
          b.createdAt.localeCompare(a.createdAt),
      ),
    [result.data],
  );
  const selected = items.find((c) => c.id === selectedId) ?? null;

  if (result.isPending) return <LoadingState variant="list" />;
  if (result.isError)
    return (
      <ErrorState
        error={result.error}
        onRetry={() => void result.refetch()}
        retrying={result.isRefetching}
      />
    );
  if (items.length === 0)
    return (
      <EmptyState
        icon={<Lightbulb size={28} />}
        title="No challenges to review"
        description="When a verified company posts a challenge, it appears here for review."
      />
    );

  return (
    <MasterDetail
      hasSelection={!!selected}
      onBack={() => setSelectedId(null)}
      backLabel="Back to challenges"
      list={
        <DataList
          label="Challenges"
          selectedId={selectedId}
          onSelect={setSelectedId}
          items={items.map((c) => ({
            id: c.id,
            title: c.title,
            subtitle: c.companyName,
            meta: <StatusBadge kind="challenge" value={c.status} />,
          }))}
        />
      }
      detail={selected && <Review key={selected.id} challenge={selected} />}
      placeholder={<p className="caption">Choose a challenge to read it and decide.</p>}
    />
  );
}

function Review({ challenge: c }: { challenge: ChallengeView }) {
  const toast = useToast();
  const client = useQueryClient();
  const [checked, setChecked] = useState<boolean[]>(CHECKS.map(() => false));
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const waiting = c.status === 'pending_review';

  const refresh = () => {
    void client.invalidateQueries({ queryKey: ['challenges'] });
    void client.invalidateQueries({ queryKey: qk.stats });
    void client.invalidateQueries({ queryKey: ['admin'] });
  };

  const approve = useMutation({
    mutationFn: () => challengesApi.reviewChallenge(c.id, true),
    onSuccess: () => {
      toast.success('Challenge published. The company was notified.');
      refresh();
    },
    onError: (e) =>
      setError(isAppError(e) ? e.message : 'Something went wrong. Nothing was changed.'),
  });

  return (
    <Card as="section" aria-labelledby={`ch-${c.id}`} className={styles.detail}>
      <div className={styles.head}>
        <h2 id={`ch-${c.id}`} className={styles.title}>
          {c.title}
        </h2>
        <StatusBadge kind="challenge" value={c.status} />
      </div>

      <dl className={styles.facts}>
        <div>
          <dt>Company</dt>
          <dd>
            {c.companyName}{' '}
            <StatusBadge kind="company" value={c.companyVerified ? 'verified' : 'unverified'} />
          </dd>
        </div>
        <div>
          <dt>Deadline</dt>
          <dd>{formatDate(c.deadline)}</dd>
        </div>
        <div>
          <dt>Posted</dt>
          <dd>{formatDate(c.createdAt)}</dd>
        </div>
        <div>
          <dt>Proposals</dt>
          <dd>{c.proposalCount}</dd>
        </div>
      </dl>

      <section aria-labelledby={`desc-${c.id}`}>
        <h3 id={`desc-${c.id}`} className={styles.h3}>
          Description
        </h3>
        <p className={styles.text}>{c.description}</p>
      </section>

      {waiting ? (
        <>
          <fieldset className={styles.checklist}>
            <legend>Checklist: tick what is true</legend>
            {CHECKS.map((label, i) => (
              <Checkbox
                key={label}
                label={label}
                checked={checked[i]}
                onChange={(e) =>
                  setChecked((cur) => cur.map((v, j) => (j === i ? e.target.checked : v)))
                }
              />
            ))}
          </fieldset>
          {!checked.every(Boolean) && (
            <p className="caption">
              Approve turns on when both are ticked. If either is not true, reject the challenge and
              say what to change.
            </p>
          )}
          {error && (
            <Alert tone="error" title="Could not finish">
              {error}
            </Alert>
          )}
          <div className={styles.actions}>
            <Button
              variant="primary"
              disabled={!checked.every(Boolean)}
              loading={approve.isPending}
              onClick={() => {
                setError(null);
                approve.mutate();
              }}
            >
              Approve challenge
            </Button>
            <Button onClick={() => setRejecting(true)}>Reject challenge</Button>
          </div>
        </>
      ) : (
        <Alert
          tone="info"
          title={
            c.status === 'published' ? 'Published' : c.status === 'rejected' ? 'Rejected' : 'Closed'
          }
        >
          {c.status === 'published'
            ? 'Students can see this challenge and send proposals.'
            : c.status === 'rejected'
              ? 'The company was told what to change.'
              : 'The deadline has passed. Students can no longer send proposals.'}
        </Alert>
      )}

      <ConfirmDialog
        open={rejecting}
        onClose={() => setRejecting(false)}
        title={`Reject “${c.title}”?`}
        description="The company gets your reason and can post a corrected challenge."
        confirmLabel="Reject challenge"
        confirmDisabled={reason.trim().length < 3}
        onConfirm={async () => {
          await challengesApi.reviewChallenge(c.id, false, reason.trim());
          toast.success('Challenge rejected. The company was notified.');
          refresh();
        }}
      >
        <Textarea
          label="Reason for the company"
          hint="Say what to change, for example “This reads as a job advert.”"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          required
        />
      </ConfirmDialog>
    </Card>
  );
}
