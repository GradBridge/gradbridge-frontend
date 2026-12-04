import { Button, Table, type Column } from '@/components/ui';
import type { TeamMemberView } from '@/types';
import { formatDate } from '@/utils/format';
import styles from '../Team.module.css';

interface Props {
  requests: TeamMemberView[];
  busy: boolean;
  onAccept: (m: TeamMemberView) => void;
  onReject: (m: TeamMemberView) => void;
}

/** Leader only. Accept is secondary (many rows); Reject goes through a confirm dialog. */
export function PendingRequests({ requests, busy, onAccept, onReject }: Props) {
  const columns: Column<TeamMemberView>[] = [
    { key: 'name', header: 'Student', rowHeader: true, render: (m) => m.name },
    { key: 'at', header: 'Requested on', render: (m) => formatDate(m.joinedAt) },
    {
      key: 'decision',
      header: 'Decision',
      render: (m) => (
        <span className={styles.rowButtons}>
          <Button aria-label={`Accept ${m.name}`} disabled={busy} onClick={() => onAccept(m)}>
            Accept
          </Button>
          <Button
            variant="tertiary"
            aria-label={`Reject ${m.name}`}
            disabled={busy}
            onClick={() => onReject(m)}
          >
            Reject
          </Button>
        </span>
      ),
    },
  ];
  return (
    <section aria-labelledby="pending-title" className={styles.section}>
      <h2 id="pending-title" className={styles.h2}>
        Pending requests ({requests.length})
      </h2>
      {requests.length === 0 ? (
        <p className={styles.muted}>No one is waiting. Share your join code to invite teammates.</p>
      ) : (
        <Table
          caption="Students waiting to join your team"
          columns={columns}
          rows={requests}
          rowKey={(m) => m.id}
        />
      )}
    </section>
  );
}
