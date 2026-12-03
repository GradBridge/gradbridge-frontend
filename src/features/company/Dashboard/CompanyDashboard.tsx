import { useQueries, useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Bookmark, Briefcase, Inbox, ShieldCheck } from 'lucide-react';
import { Alert, Card, EmptyState, buttonStyles } from '@/components/ui';
import { PageHeader, StatCard, StatusBadge } from '@/components/patterns';
import { QueryState } from '@/components/states';
import { useCompanyStatus } from '@/hooks/useCompanyStatus';
import { challengesApi, companiesApi, projectsApi } from '@/services/api';
import { qk } from '@/services/queryKeys';
import { formatDate } from '@/utils/format';
import { paths } from '@/routes/paths';
import styles from './CompanyDashboard.module.css';

export default function CompanyDashboard() {
  const { company, isVerified } = useCompanyStatus();
  const requests = useQuery({
    queryKey: qk.contactRequests,
    queryFn: companiesApi.listContactRequests,
  });
  const challenges = useQuery({
    queryKey: qk.challenges.mine,
    queryFn: challengesApi.listMyChallenges,
  });
  const saved = useQuery({ queryKey: qk.saved, queryFn: companiesApi.listSavedProjectIds });
  const savedProjects = useQueries({
    queries: (saved.data ?? []).slice(0, 3).map((id) => ({
      queryKey: qk.projects.detail(id),
      queryFn: () => projectsApi.getPublicProject(id),
    })),
  });

  const active = challenges.data?.filter(
    (c) => c.status === 'published' && new Date(c.deadline) > new Date(),
  );
  const pending = requests.data?.filter(
    (r) => r.status === 'pending' || r.status === 'student_accepted',
  );

  return (
    <div className="page">
      <PageHeader
        title={company ? `Welcome, ${company.name}` : 'Dashboard'}
        meta={
          company && (
            <>
              <StatusBadge kind="company" value={company.status} />
            </>
          )
        }
        action={
          isVerified ? (
            <Link to={paths.home} className={buttonStyles('primary')}>
              Browse projects
            </Link>
          ) : (
            <Link to={paths.company.verification} className={buttonStyles('primary')}>
              Complete verification
            </Link>
          )
        }
      />

      {company && !isVerified && (
        <Alert tone="warning" title="Verification needed">
          Until the college verifies your company you can browse projects but not show interest,
          post challenges or book job-fair slots.{' '}
          <Link to={paths.company.verification} className="link-target">
            See your verification status
          </Link>
          .
        </Alert>
      )}
      {isVerified && (
        <p className="caption">
          <ShieldCheck size={14} aria-hidden="true" /> Verified means the college checked your
          company, so you can show interest, post challenges and book job-fair slots. You never see
          student contact details; the college arranges every contact.
        </p>
      )}

      <section aria-label="Summary" className={styles.stats}>
        <StatCard
          label="Saved projects"
          value={saved.data?.length ?? '–'}
          icon={<Bookmark size={20} />}
          to={paths.company.projects}
        />
        <StatCard
          label="Contact requests"
          value={requests.data?.length ?? '–'}
          helper={pending ? `${pending.length} waiting` : undefined}
          icon={<Inbox size={20} />}
          to={paths.company.requests}
        />
        <StatCard
          label="Active challenges"
          value={active?.length ?? '–'}
          icon={<Briefcase size={20} />}
          to={paths.company.challenges}
        />
      </section>

      <div className={styles.cols}>
        <section aria-labelledby="req-h">
          <h2 id="req-h">Pending requests first</h2>
          <QueryState
            query={requests}
            loading="list"
            isEmpty={(d) => d.length === 0}
            empty={
              <EmptyState
                title="No contact requests"
                description="Show interest in a project to start one."
              />
            }
          >
            {(data) => (
              <Card padded={false}>
                <ul className={styles.list}>
                  {[...data]
                    .sort((a, b) => Number(b.status === 'pending') - Number(a.status === 'pending'))
                    .slice(0, 4)
                    .map((r) => (
                      <li key={r.id}>
                        <Link to={paths.company.requests} className={styles.row}>
                          <span>{r.projectName}</span>
                          <StatusBadge kind="contact" value={r.status} />
                        </Link>
                      </li>
                    ))}
                </ul>
              </Card>
            )}
          </QueryState>
        </section>

        <section aria-labelledby="ch-h">
          <h2 id="ch-h">Active challenges</h2>
          <QueryState
            query={challenges}
            loading="list"
            isEmpty={(d) => d.length === 0}
            empty={
              <EmptyState
                title="No challenges yet"
                description="Post a real problem for student teams."
              />
            }
          >
            {(data) => (
              <Card padded={false}>
                <ul className={styles.list}>
                  {data.slice(0, 4).map((c) => (
                    <li key={c.id}>
                      <Link to={paths.company.challenges} className={styles.row}>
                        <span>
                          {c.title} <span className="caption">· due {formatDate(c.deadline)}</span>
                        </span>
                        <StatusBadge kind="challenge" value={c.status} />
                      </Link>
                    </li>
                  ))}
                </ul>
              </Card>
            )}
          </QueryState>
        </section>
      </div>

      <section aria-labelledby="sl-h">
        <h2 id="sl-h">Shortlist</h2>
        <QueryState
          query={saved}
          loading="list"
          isEmpty={(d) => d.length === 0}
          empty={
            <EmptyState
              title="No saved projects"
              description="Save projects you like to compare them."
            />
          }
        >
          {() => (
            <Card>
              <ul className={styles.plain}>
                {savedProjects.map((q, i) =>
                  q.data ? (
                    <li key={q.data.id}>
                      <Link to={paths.project(q.data.id)} className="link-target">
                        {q.data.name}
                      </Link>
                    </li>
                  ) : (
                    <li key={i} className="caption">
                      {q.isError ? 'This project is no longer available.' : 'Loading…'}
                    </li>
                  ),
                )}
              </ul>
              <Link to={paths.company.projects} className={buttonStyles('secondary')}>
                Compare
              </Link>
            </Card>
          )}
        </QueryState>
      </section>
    </div>
  );
}
