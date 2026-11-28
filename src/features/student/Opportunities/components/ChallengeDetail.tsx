import { useEffect, useState } from 'react';
import { Alert, Card } from '@/components/ui';
import type { ChallengeView } from '@/services/api/challenges';
import { daysLeft, formatDate } from '@/utils/format';
import { ProposalSection } from './ProposalForm';
import styles from '../Opportunities.module.css';

export const closesText = (c: { deadline: string }) => {
  const d = daysLeft(c.deadline);
  return d <= 0 ? 'Closes today' : d === 1 ? '1 day left' : `${d} days left`;
};

export function ClosedNotice() {
  return (
    <Alert tone="warning" title="Closed">
      This challenge is no longer accepting proposals.
    </Alert>
  );
}

export function ChallengeDetail({ challenge: c }: { challenge: ChallengeView }) {
  const [closed, setClosed] = useState(false);
  // flip to Closed the moment the deadline passes, even if nothing is refetched
  useEffect(() => {
    const ms = new Date(c.deadline).getTime() - Date.now();
    if (ms <= 0 || ms > 2_000_000_000) return;
    const h = window.setTimeout(() => setClosed(true), ms);
    return () => window.clearTimeout(h);
  }, [c.deadline]);
  const isClosed = closed || new Date(c.deadline).getTime() < Date.now();
  return (
    <Card>
      <div className={styles.detail}>
        <div>
          <h2 className={styles.title}>{c.title}</h2>
          <p className="caption">
            {c.companyName}
            {c.companyVerified ? ' · Verified company' : ''} · closes {formatDate(c.deadline)} (
            {closesText(c)})
          </p>
        </div>
        <p className={styles.desc}>{c.description}</p>
        {isClosed ? (
          <ClosedNotice />
        ) : (
          <ProposalSection
            challengeId={c.id}
            deadline={c.deadline}
            onClosed={() => setClosed(true)}
          />
        )}
      </div>
    </Card>
  );
}
