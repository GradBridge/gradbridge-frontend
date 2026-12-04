import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Inbox } from 'lucide-react';
import { Alert, Button, Card, EmptyState } from '@/components/ui';
import { ConfirmDialog, DataList, MasterDetail, StatusBadge } from '@/components/patterns';
import { ErrorState, LoadingState } from '@/components/states';
import { useToast } from '@/hooks/useToast';
import { companiesApi } from '@/services/api';
import { qk } from '@/services/queryKeys';
import { formatDate } from '@/utils/format';
import { S } from '@/utils/strings';
import { isAppError, type ContactRequestView } from '@/types';
import styles from './Requests.module.css';

/** What the student leader answered, and what the college has done, in words. */
function responseText(r: ContactRequestView): string {
  const on = (iso?: string) => (iso ? ` on ${formatDate(iso)}` : '');
  switch (r.status) {
    case 'pending':
      return 'The team leader has not answered yet. You can decide once the team accepts.';
    case 'student_accepted':
      return `The team leader accepted${on(r.studentRespondedAt)}. It is waiting for the college.`;
    case 'student_declined':
      return `The team leader declined${on(r.studentRespondedAt)}. Nothing more to do.`;
    case 'approved':
      return `The team accepted. You approved this request${on(r.decidedAt)} and the company was told.`;
    case 'declined':
      return `The team accepted. You declined this request${on(r.decidedAt)}; the company received a polite message.`;
  }
}

export function ContactRequestsPanel() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const result = useQuery({
    queryKey: qk.contactRequests,
    queryFn: () => companiesApi.listContactRequests(),
  });

  // Requests that wait for the college come first.
  const items = useMemo(
    () =>
      [...(result.data ?? [])].sort(
        (a, b) =>
          Number(b.status === 'student_accepted') - Number(a.status === 'student_accepted') ||
          b.createdAt.localeCompare(a.createdAt),
      ),
    [result.data],
  );
  const selected = items.find((r) => r.id === selectedId) ?? null;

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
        icon={<Inbox size={28} />}
        title="No contact requests"
        description="When a verified company asks to reach a team, the request appears here."
      />
    );

  return (
    <MasterDetail
      hasSelection={!!selected}
      onBack={() => setSelectedId(null)}
      backLabel="Back to requests"
      list={
        <DataList
          label="Contact requests"
          selectedId={selectedId}
          onSelect={setSelectedId}
          items={items.map((r) => ({
            id: r.id,
            title: r.companyName,
            subtitle: r.projectName,
            meta: <StatusBadge kind="contact" value={r.status} />,
          }))}
        />
      }
      detail={selected && <Decision key={selected.id} request={selected} />}
      placeholder={<p className="caption">Choose a request to see the details and decide.</p>}
    />
  );
}

function Decision({ request: r }: { request: ContactRequestView }) {
  const toast = useToast();
  const client = useQueryClient();
  const [declining, setDeclining] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const canDecide = r.status === 'student_accepted';

  const refresh = () => {
    void client.invalidateQueries({ queryKey: qk.contactRequests });
    void client.invalidateQueries({ queryKey: qk.stats });
    void client.invalidateQueries({ queryKey: ['admin'] });
  };

  const approve = useMutation({
    mutationFn: () => companiesApi.decideContactRequest(r.id, true),
    onSuccess: () => {
      toast.success('Request approved. The company was notified.');
      refresh();
    },
    onError: (e) =>
      setError(isAppError(e) ? e.message : 'Something went wrong. Nothing was changed.'),
  });

  return (
    <Card as="section" aria-labelledby={`req-${r.id}`} className={styles.detail}>
      <div className={styles.head}>
        <h2 id={`req-${r.id}`} className={styles.title}>
          {r.companyName} → {r.projectName}
        </h2>
        <StatusBadge kind="contact" value={r.status} />
      </div>

      <dl className={styles.facts}>
        <div>
          <dt>Company</dt>
          <dd>
            {r.companyName}{' '}
            <StatusBadge kind="company" value={r.companyVerified ? 'verified' : 'unverified'} />
          </dd>
        </div>
        <div>
          <dt>Project</dt>
          <dd>
            {r.projectName} · {r.teamName}
          </dd>
        </div>
        <div>
          <dt>Sent</dt>
          <dd>{formatDate(r.createdAt)}</dd>
        </div>
      </dl>

      <section aria-labelledby={`msg-${r.id}`}>
        <h3 id={`msg-${r.id}`} className={styles.h3}>
          Message from the company
        </h3>
        <blockquote className={styles.quote}>{r.message}</blockquote>
      </section>

      <section aria-labelledby={`res-${r.id}`}>
        <h3 id={`res-${r.id}`} className={styles.h3}>
          The team’s response
        </h3>
        <p>{responseText(r)}</p>
      </section>

      <p className="caption">{S.contactCollege}</p>

      {error && (
        <Alert tone="error" title="Could not finish">
          {error}
        </Alert>
      )}
      {canDecide && (
        <div className={styles.actions}>
          <Button variant="primary" onClick={() => approve.mutate()} loading={approve.isPending}>
            Approve request
          </Button>
          <Button onClick={() => setDeclining(true)}>Decline request</Button>
        </div>
      )}

      <ConfirmDialog
        open={declining}
        onClose={() => setDeclining(false)}
        title={`Decline ${r.companyName}’s request?`}
        description="The company receives a polite message that the request cannot go ahead. No reason is sent."
        confirmLabel="Decline request"
        onConfirm={async () => {
          await companiesApi.decideContactRequest(r.id, false);
          toast.success('Request declined. The company was notified politely.');
          refresh();
        }}
      />
    </Card>
  );
}
