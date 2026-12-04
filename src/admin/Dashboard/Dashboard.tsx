import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { CalendarDays, Clock, FileCheck2, XCircle, Inbox } from 'lucide-react';
import { Card, EmptyState, buttonStyles } from '@/components/ui';
import { PageHeader, StatCard, StatusBadge } from '@/components/patterns';
import { ErrorState, QueryState } from '@/components/states';
import { adminApi, eventsApi } from '@/services/api';
import { qk } from '@/services/queryKeys';
import { paths } from '@/routes/paths';
import { ACADEMIC_YEAR } from '@/utils/constants';
import { formatDate } from '@/utils/format';
import type { AppEvent, StatsSummary } from '@/types';
import styles from './Dashboard.module.css';

interface Queue {
  id: string;
  title: string;
  count: number;
  to: string;
  /** What "waiting" means for this queue, in words. */
  hint: string;
}

function queuesOf(s: StatsSummary): Queue[] {
  return [
    {
      id: 'companies',
      title: 'Company verification',
      count: s.counts.pendingCompanies,
      to: paths.admin.companies,
      hint: 'Companies waiting to be verified',
    },
    {
      id: 'requests',
      title: 'Contact requests',
      count: s.counts.pendingContactRequests,
      to: paths.admin.requests,
      hint: 'Requests the team accepted, waiting for the college',
    },
    {
      id: 'challenges',
      title: 'Company challenges',
      count: s.counts.pendingChallenges,
      to: `${paths.admin.requests}?tab=challenges`,
      hint: 'Challenges waiting for review',
    },
    {
      id: 'projects',
      title: 'Projects awaiting approval',
      count: s.counts.pendingProjects,
      to: `${paths.admin.projects}?status=pending_approval`,
      hint: 'Submitted for publishing; the supervising doctor decides',
    },
  ];
}

/** The next event is the first one that has not happened yet (events arrive sorted by date). */
function nextEvent(events: AppEvent[], now = new Date()): AppEvent | undefined {
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  return events.find((e) => new Date(e.date).getTime() >= today.getTime());
}

const countText = (n: number) => (n === 0 ? 'Nothing waiting' : `${n} waiting`);

export default function AdminDashboard() {
  const stats = useQuery({ queryKey: qk.stats, queryFn: () => adminApi.getStats() });
  const events = useQuery({ queryKey: qk.events.all, queryFn: () => eventsApi.listEvents() });

  return (
    <div className="page">
      <QueryState query={stats} loading="page" errorTitle="Could not load the college dashboard">
        {(s) => {
          const queues = queuesOf(s);
          // The primary action goes to the first queue the college itself has to act on.
          const urgent = queues.slice(0, 3).find((q) => q.count > 0);
          return (
            <>
              <PageHeader
                title="College dashboard"
                description={`College overview · academic year ${ACADEMIC_YEAR}`}
                action={
                  urgent && (
                    <Link to={urgent.to} className={buttonStyles('primary')}>
                      Review waiting items
                    </Link>
                  )
                }
              />

              <section aria-labelledby="metrics" className={styles.section}>
                <h2 id="metrics" className="sr-only">
                  Project and request totals
                </h2>
                <div className={styles.metrics}>
                  <StatCard
                    label="Pending approval"
                    value={s.projectsByStatus.pending_approval}
                    helper="Projects waiting for the doctor"
                    icon={<Clock size={20} />}
                    to={`${paths.admin.projects}?status=pending_approval`}
                    tone={s.projectsByStatus.pending_approval ? 'warning' : 'default'}
                  />
                  <StatCard
                    label="Published"
                    value={s.projectsByStatus.published}
                    helper="Approved and visible"
                    icon={<FileCheck2 size={20} />}
                    to={`${paths.admin.projects}?status=published`}
                    tone="success"
                  />
                  <StatCard
                    label="Rejected"
                    value={s.projectsByStatus.rejected}
                    helper="Sent back to the team"
                    icon={<XCircle size={20} />}
                    to={`${paths.admin.projects}?status=rejected`}
                    tone={s.projectsByStatus.rejected ? 'danger' : 'default'}
                  />
                  <StatCard
                    label="Contact requests"
                    value={s.counts.pendingContactRequests}
                    helper="Waiting for the college"
                    icon={<Inbox size={20} />}
                    to={paths.admin.requests}
                  />
                </div>
              </section>

              <section aria-labelledby="queues" className={styles.section}>
                <h2 id="queues" className={styles.h2}>
                  Review queues
                </h2>
                <Card padded={false}>
                  <ul className={styles.queues} aria-label="Review queues">
                    {queues.map((q) => (
                      <li key={q.id} className={styles.queue}>
                        <div className={styles.queueText}>
                          <p className={styles.queueTitle}>{q.title}</p>
                          <p className="caption">
                            <strong>{countText(q.count)}</strong> · {q.hint}
                          </p>
                        </div>
                        <Link
                          to={q.to}
                          className={buttonStyles('secondary')}
                          aria-label={`${q.id === 'projects' ? 'View' : 'Review'} ${q.title.toLowerCase()}`}
                        >
                          {q.id === 'projects' ? 'View' : 'Review'}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </Card>
              </section>
            </>
          );
        }}
      </QueryState>

      <section aria-labelledby="next-event" className={styles.section}>
        <div className={styles.sectionHead}>
          <h2 id="next-event" className={styles.h2}>
            Next event
          </h2>
          <Link to={paths.admin.events} className={styles.textLink}>
            All events
          </Link>
        </div>
        {events.isPending ? (
          <p className="caption" role="status">
            Loading events…
          </p>
        ) : events.isError ? (
          <ErrorState
            title="Could not load events"
            error={events.error}
            onRetry={() => void events.refetch()}
            retrying={events.isRefetching}
          />
        ) : (
          (() => {
            const ev = nextEvent(events.data);
            if (!ev)
              return (
                <EmptyState
                  icon={<CalendarDays size={28} />}
                  title="No upcoming events"
                  description="Defense sessions and job fairs you create will appear here."
                  action={
                    <Link to={paths.admin.events} className={buttonStyles('secondary')}>
                      Go to events
                    </Link>
                  }
                />
              );
            return (
              <Card className={styles.event}>
                <div className={styles.eventText}>
                  <p className={styles.queueTitle}>{ev.title}</p>
                  <p className="caption">
                    {formatDate(ev.date)} · {ev.location}
                    {ev.type === 'defense'
                      ? ` · ${ev.projects.length} projects`
                      : ` · ${ev.slots.filter((x) => x.companyId).length} of ${ev.slots.length} slots booked`}
                  </p>
                </div>
                <StatusBadge kind="event" value={ev.type} />
                <Link
                  to={paths.admin.events}
                  className={buttonStyles('secondary')}
                  aria-label={`Manage ${ev.title}`}
                >
                  Manage
                </Link>
              </Card>
            );
          })()
        )}
      </section>

      <p className="caption">
        Projects per department and the most-used technologies are in{' '}
        <Link to={paths.admin.reports} className={styles.textLink}>
          Reports
        </Link>
        . Every admin decision is written to the{' '}
        <Link to={paths.admin.audit} className={styles.textLink}>
          Audit / Activity
        </Link>{' '}
        log.
      </p>
    </div>
  );
}
