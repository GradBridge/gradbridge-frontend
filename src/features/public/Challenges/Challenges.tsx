import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { CalendarClock, ShieldCheck } from 'lucide-react';
import { Badge, Card, EmptyState, buttonStyles } from '@/components/ui';
import { DataList, MasterDetail, PageHeader } from '@/components/patterns';
import { ErrorState, LoadingState } from '@/components/states';
import { useAuth } from '@/hooks/useAuth';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { loginUrl, paths } from '@/routes/paths';
import { challengesApi } from '@/services/api';
import type { ChallengeView } from '@/services/api/challenges';
import { qk } from '@/services/queryKeys';
import { daysLeft, formatDate } from '@/utils/format';
import styles from './Challenges.module.css';

/** "12 days left", "Closes today", or "Closed" once the deadline has passed. */
export function deadlineText(deadline: string): { text: string; closed: boolean } {
  const d = daysLeft(deadline);
  if (d < 0) return { text: 'Closed', closed: true };
  if (d === 0) return { text: 'Closes today', closed: false };
  return { text: d === 1 ? '1 day left' : `${d} days left`, closed: false };
}

function Detail({ c, showLogin }: { c: ChallengeView; showLogin: boolean }) {
  const loc = useLocation();
  const dl = deadlineText(c.deadline);
  return (
    <Card className={styles.detail}>
      <div className={styles.detailHead}>
        <h2>{c.title}</h2>
        <p className={styles.company}>
          {c.companyName}
          {c.companyVerified && (
            <Badge tone="success" icon={<ShieldCheck size={14} aria-hidden="true" />}>
              Verified company
            </Badge>
          )}
        </p>
      </div>
      <p className={styles.desc}>{c.description}</p>
      <p className={styles.deadline}>
        <CalendarClock size={18} aria-hidden="true" />
        <span>
          Deadline: <strong>{formatDate(c.deadline)}</strong>
        </span>
        {dl.closed ? (
          <Badge tone="neutral">Closed</Badge>
        ) : (
          <Badge tone={daysLeft(c.deadline) <= 7 ? 'warning' : 'info'}>{dl.text}</Badge>
        )}
      </p>
      {showLogin && !dl.closed && (
        <div>
          <Link to={loginUrl(loc.pathname)} className={buttonStyles('primary')}>
            Log in
          </Link>
          <p className="caption">Log in with a student account to send a proposal.</p>
        </div>
      )}
    </Card>
  );
}

export default function Challenges() {
  const { id } = useParams();
  const { user, role } = useAuth();
  const navigate = useNavigate();
  const wide = useMediaQuery('(min-width: 1024px)');
  const q = useQuery({
    queryKey: qk.challenges.public,
    queryFn: () => challengesApi.listPublicChallenges(),
  });

  // students use their own Opportunities page
  if (role === 'student') return <Navigate to={paths.student.studentChallenges} replace />;

  const items = q.data ?? [];
  const selectedId = id ?? (wide ? items[0]?.id : undefined);
  const selected = items.find((c) => c.id === selectedId);

  return (
    <div className="page">
      <PageHeader
        title="Open challenges"
        description="Real problems that verified companies want graduating teams to solve."
      />
      {q.isPending ? (
        <LoadingState variant="list" />
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={() => void q.refetch()} retrying={q.isRefetching} />
      ) : items.length === 0 ? (
        <EmptyState
          title="No open challenges right now"
          description="Companies post new challenges during the year. Check again soon."
          action={
            <Link to={paths.home} className={buttonStyles('primary')}>
              Browse projects
            </Link>
          }
        />
      ) : (
        <MasterDetail
          hasSelection={!!selectedId}
          onBack={() => navigate(paths.challenges)}
          backLabel="Back to challenges"
          list={
            <DataList
              label="Open challenges"
              selectedId={selectedId}
              onSelect={(cid) => navigate(paths.challenge(cid))}
              items={items.map((c) => {
                const dl = deadlineText(c.deadline);
                return {
                  id: c.id,
                  title: c.title,
                  subtitle: c.companyName,
                  meta: <Badge tone={dl.closed ? 'neutral' : 'info'}>{dl.text}</Badge>,
                };
              })}
            />
          }
          detail={
            selected ? (
              <Detail c={selected} showLogin={!user} />
            ) : (
              <EmptyState
                title="This challenge is not open"
                description="It may be closed, still waiting for review, or the link is wrong."
                action={
                  <Link to={paths.challenges} className={buttonStyles('secondary')}>
                    See open challenges
                  </Link>
                }
              />
            )
          }
        />
      )}
    </div>
  );
}
