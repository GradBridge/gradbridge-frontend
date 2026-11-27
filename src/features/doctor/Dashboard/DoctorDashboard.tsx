import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { CalendarClock, ClipboardCheck, FileText, Users } from 'lucide-react';
import { Card, EmptyState, buttonStyles } from '@/components/ui';
import { PageHeader, StatCard, StatusBadge } from '@/components/patterns';
import { QueryState } from '@/components/states';
import { useAuth } from '@/hooks/useAuth';
import { doctorApi, reportsApi } from '@/services/api';
import { qk } from '@/services/queryKeys';
import type { ProgressHealth, TeamSummary } from '@/types';
import { timeAgo } from '@/utils/format';
import { nextOccurrence, slotLabel } from '@/utils/meetings';
import { paths } from '@/routes/paths';
import styles from './DoctorDashboard.module.css';

const RISK_ORDER: Record<ProgressHealth, number> = { late: 0, at_risk: 1, on_track: 2 };

/** Sorting rule shown on screen: late first, then at risk, then on track; more overdue tasks first. */
export function sortByRisk(teams: TeamSummary[]): TeamSummary[] {
  return [...teams].sort(
    (a, b) => RISK_ORDER[a.health] - RISK_ORDER[b.health] || b.overdue - a.overdue,
  );
}

export default function DoctorDashboard() {
  const { user } = useAuth();
  const teams = useQuery({ queryKey: qk.doctor.teams, queryFn: doctorApi.listTeamSummaries });
  const requests = useQuery({
    queryKey: qk.doctor.requests,
    queryFn: doctorApi.listSupervisionRequests,
  });
  const reports = useQuery({ queryKey: qk.doctor.reports, queryFn: reportsApi.listDoctorReports });
  const reviews = useQuery({ queryKey: qk.doctor.reviews, queryFn: doctorApi.listReviews });
  const meetings = useQuery({ queryKey: qk.meetings(), queryFn: () => doctorApi.listMeetings() });

  const pendingRequests = requests.data?.filter((r) => r.status === 'pending').length;
  const unread = reports.data?.filter((r) => !r.readByDoctor).length;
  const waiting = reviews.data?.filter((r) => r.reviewDecision === 'pending').length;

  return (
    <div className="page">
      <PageHeader
        title={`Welcome, ${user?.name ?? 'Doctor'}`}
        description="What needs your attention across your supervised teams."
      />

      <section aria-label="Summary" className={styles.stats}>
        <StatCard
          label="Supervised teams"
          value={teams.data?.length ?? '–'}
          icon={<Users size={20} />}
          to={paths.doctor.projects}
        />
        <StatCard
          label="Pending requests"
          value={pendingRequests ?? '–'}
          icon={<ClipboardCheck size={20} />}
          to={paths.doctor.requests}
          tone={pendingRequests ? 'warning' : 'default'}
        />
        <StatCard
          label="Reports to read"
          value={unread ?? '–'}
          icon={<FileText size={20} />}
          to={paths.doctor.reports}
          tone={unread ? 'warning' : 'default'}
        />
        <StatCard
          label="Reviews waiting"
          value={waiting ?? '–'}
          icon={<ClipboardCheck size={20} />}
          to={paths.doctor.reviews}
          tone={waiting ? 'warning' : 'default'}
        />
      </section>

      <section aria-labelledby="attention">
        <h2 id="attention">Teams needing attention</h2>
        <p className="caption">Sorted by risk: Late, then At risk, then On track.</p>
        <QueryState
          query={teams}
          loading="list"
          isEmpty={(d) => d.length === 0}
          empty={
            <EmptyState
              title="No supervised teams yet"
              description="Accept a supervision request to follow a team."
              action={
                <Link to={paths.doctor.requests} className={buttonStyles('primary')}>
                  Open requests
                </Link>
              }
            />
          }
        >
          {(data) => (
            <ul className={styles.list}>
              {sortByRisk(data).map((t) => (
                <li key={t.teamId}>
                  <Link to={paths.doctor.team(t.teamId)} className={styles.row}>
                    <span className={styles.rowMain}>
                      <strong>
                        {t.teamName} · {t.projectName}
                      </strong>
                      <span className="caption">
                        {t.progress}% done · phase {t.currentPhase}
                      </span>
                    </span>
                    <span className={styles.rowMeta}>
                      <StatusBadge kind="health" value={t.health} />
                      <span className="caption">
                        {t.overdue === 1 ? '1 overdue task' : `${t.overdue} overdue tasks`}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </QueryState>
      </section>

      <div className={styles.two}>
        <section aria-labelledby="latest">
          <h2 id="latest">Latest weekly reports</h2>
          <QueryState
            query={reports}
            loading="list"
            isEmpty={(d) => d.length === 0}
            empty={<EmptyState title="No reports yet" description="Reports sent by teams appear here." />}
          >
            {(data) => (
              <Card padded={false}>
                <ul className={styles.list}>
                  {[...data]
                    .sort((a, b) => b.sentAt.localeCompare(a.sentAt))
                    .slice(0, 3)
                    .map((r) => (
                      <li key={r.id}>
                        <Link to={`${paths.doctor.reports}?open=${r.id}`} className={styles.row}>
                          <span className={styles.rowMain}>
                            <strong>{r.teamName}</strong>
                            <span className="caption">
                              {r.projectName} · {timeAgo(r.sentAt)}
                            </span>
                          </span>
                          <span className="caption">{r.readByDoctor ? 'Read' : 'Unread'}</span>
                        </Link>
                      </li>
                    ))}
                </ul>
              </Card>
            )}
          </QueryState>
        </section>

        <section aria-labelledby="meet">
          <h2 id="meet">Next meetings</h2>
          <QueryState
            query={meetings}
            loading="list"
            isEmpty={(d) => d.length === 0}
            empty={
              <EmptyState
                title="No meetings set"
                description="Set a weekly meeting for a team."
                action={
                  <Link to={paths.doctor.meetings} className={buttonStyles('primary')}>
                    Set a meeting
                  </Link>
                }
              />
            }
          >
            {(data) => (
              <Card padded={false}>
                <ul className={styles.list}>
                  {[...data]
                    .sort(
                      (a, b) =>
                        nextOccurrence(a.day, a.time).getTime() -
                        nextOccurrence(b.day, b.time).getTime(),
                    )
                    .slice(0, 3)
                    .map((m) => (
                      <li key={m.id}>
                        <Link to={paths.doctor.meetings} className={styles.row}>
                          <span className={styles.rowMain}>
                            <strong>{m.teamName}</strong>
                            <span className="caption">{m.location}</span>
                          </span>
                          <span className={styles.rowMeta}>
                            <CalendarClock size={16} aria-hidden="true" />
                            {slotLabel(m)}
                          </span>
                        </Link>
                      </li>
                    ))}
                </ul>
              </Card>
            )}
          </QueryState>
        </section>
      </div>
    </div>
  );
}
