import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ClipboardCheck } from 'lucide-react';
import { Alert, Button, EmptyState, SegmentedControl, Textarea } from '@/components/ui';
import { DataList, MasterDetail, PageHeader, StatusBadge } from '@/components/patterns';
import { QueryState, ErrorState, LoadingState } from '@/components/states';
import { useToast } from '@/hooks/useToast';
import { doctorApi, projectsApi } from '@/services/api';
import { qk } from '@/services/queryKeys';
import { isAppError, type ReviewDecision, type ReviewItem } from '@/types';
import { formatDate } from '@/utils/format';
import { FIELD_LABEL } from '@/utils/strings';
import styles from './ProjectReviews.module.css';

const MIN_REASON = 10;

function ReviewPanel({ item }: { item: ReviewItem }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState('');
  const [touched, setTouched] = useState(false);
  const record = useQuery({
    queryKey: qk.projects.record(item.projectId),
    queryFn: () => projectsApi.getProjectRecord(item.projectId),
  });
  const decide = useMutation({
    mutationFn: (v: { decision: 'approved' | 'rejected'; reason?: string }) =>
      doctorApi.decideReview(item.projectId, v.decision, v.reason),
    onSuccess: async (_d, v) => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: qk.doctor.reviews }),
        qc.invalidateQueries({ queryKey: qk.projects.all }),
        qc.invalidateQueries({ queryKey: qk.doctor.teams }),
      ]);
      toast.success(
        v.decision === 'approved' ? 'Project published' : 'Project rejected',
        v.decision === 'approved' ? 'It now appears on the public home page at its privacy level.' : 'The team can see your reason and resubmit.',
      );
    },
    onError: (e) => toast.error('Could not record the decision', isAppError(e) ? e.message : 'Nothing was changed.'),
  });

  if (record.isPending) return <LoadingState />;
  if (record.isError) return <ErrorState error={record.error} onRetry={() => void record.refetch()} />;
  const p = record.data;
  const pending = item.reviewDecision === 'pending' && item.status === 'pending_approval';
  const reasonError = touched && reason.trim().length < MIN_REASON ? `Explain what to fix (at least ${MIN_REASON} characters).` : undefined;

  const reject = () => {
    setTouched(true);
    if (reason.trim().length < MIN_REASON) return;
    decide.mutate({ decision: 'rejected', reason: reason.trim() });
  };

  return (
    <article aria-labelledby="rev-title" className={styles.panel}>
      <header>
        <h2 id="rev-title">{p.name}</h2>
        <p className="caption">
          {item.teamName} · {FIELD_LABEL[p.field]} · {p.department}
        </p>
        <StatusBadge kind="review" value={item.reviewDecision} />
      </header>

      <section aria-labelledby="rev-content">
        <h3 id="rev-content">Submitted content</h3>
        <dl className={styles.dl}>
          <dt>Problem</dt>
          <dd>{p.problem}</dd>
          <dt>Solution</dt>
          <dd>{p.solution}</dd>
          <dt>Results</dt>
          <dd>{p.results.map((r) => `${r.label}: ${r.value}`).join(' · ') || 'None'}</dd>
          <dt>Technologies</dt>
          <dd>{p.technologies.join(', ') || 'None'}</dd>
          <dt>Readiness</dt>
          <dd>
            <StatusBadge kind="readiness" value={p.readiness} />
          </dd>
        </dl>
      </section>

      <section aria-labelledby="rev-consent">
        <h3 id="rev-consent">Consent and privacy</h3>
        <p>
          Privacy level: <StatusBadge kind="privacy" value={p.privacy} />
        </p>
        <p>
          {p.review?.consentGiven
            ? `The team gave consent to publish${p.review.consentAt ? ` on ${formatDate(p.review.consentAt)}` : ''}.`
            : 'No consent was recorded.'}
        </p>
      </section>

      {pending ? (
        <div className={styles.decide}>
          {rejecting && (
            <Textarea
              label="Reason for rejecting"
              required
              hint="The team sees this and can fix and resubmit."
              error={reasonError}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              onBlur={() => setTouched(true)}
            />
          )}
          <div className={styles.actions}>
            {!rejecting ? (
              <>
                <Button
                  variant="primary"
                  loading={decide.isPending}
                  disabled={!p.review?.consentGiven}
                  onClick={() => decide.mutate({ decision: 'approved' })}
                >
                  Approve and publish
                </Button>
                <Button variant="secondary" onClick={() => setRejecting(true)}>
                  Reject…
                </Button>
              </>
            ) : (
              <>
                <Button variant="danger" loading={decide.isPending} onClick={reject}>
                  Reject project
                </Button>
                <Button variant="tertiary" onClick={() => setRejecting(false)}>
                  Back
                </Button>
              </>
            )}
          </div>
          {!p.review?.consentGiven && <p className="caption">Approval is disabled until consent is recorded.</p>}
        </div>
      ) : (
        <Alert tone={item.reviewDecision === 'approved' ? 'success' : 'warning'} title={item.reviewDecision === 'approved' ? 'Approved and published' : 'Rejected'}>
          {item.reason ?? 'No reason recorded.'}
        </Alert>
      )}
    </article>
  );
}

export default function ProjectReviews() {
  const [filter, setFilter] = useState<ReviewDecision>('pending');
  const [selected, setSelected] = useState<string | null>(null);
  const query = useQuery({ queryKey: qk.doctor.reviews, queryFn: doctorApi.listReviews });
  const counts = (d: ReviewItem[], k: ReviewDecision) => d.filter((r) => r.reviewDecision === k).length;

  return (
    <div className="page">
      <PageHeader
        title="Project reviews"
        description="Check what a team wants to publish, then approve or reject it."
      />
      <QueryState
        query={query}
        loading="list"
        isEmpty={(d) => d.length === 0}
        empty={<EmptyState icon={<ClipboardCheck size={28} />} title="Nothing to review" description="Projects the team submits for publication appear here." />}
      >
        {(all) => {
          const list = all.filter((r) => r.reviewDecision === filter);
          const item = list.find((r) => r.projectId === selected) ?? null;
          return (
            <div className={styles.wrap}>
              <SegmentedControl
                label="Filter reviews"
                value={filter}
                onChange={(v) => {
                  setFilter(v as ReviewDecision);
                  setSelected(null);
                }}
                options={[
                  { value: 'pending', label: `Pending (${counts(all, 'pending')})` },
                  { value: 'approved', label: `Approved (${counts(all, 'approved')})` },
                  { value: 'rejected', label: `Rejected (${counts(all, 'rejected')})` },
                ]}
              />
              {list.length === 0 ? (
                <EmptyState title="No projects here" description="Try another filter." />
              ) : (
                <MasterDetail
                  hasSelection={!!item}
                  onBack={() => setSelected(null)}
                  list={
                    <DataList
                      label="Review queue"
                      selectedId={selected}
                      onSelect={setSelected}
                      items={list.map((r) => ({
                        id: r.projectId,
                        title: r.projectName,
                        subtitle: `${r.teamName} · ${r.field}`,
                        meta: <StatusBadge kind="review" value={r.reviewDecision} />,
                      }))}
                    />
                  }
                  detail={item && <ReviewPanel key={item.projectId} item={item} />}
                  placeholder={<p className="caption">Select a project to review it.</p>}
                />
              )}
            </div>
          );
        }}
      </QueryState>
    </div>
  );
}
