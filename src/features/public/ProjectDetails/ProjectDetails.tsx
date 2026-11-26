import { Link, useLocation, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ExternalLink, ShieldCheck } from 'lucide-react';
import { Accordion, Badge, EmptyState, buttonStyles } from '@/components/ui';
import { PageHeader, StatusBadge } from '@/components/patterns';
import { AccessDeniedState, ErrorState, LoadingState } from '@/components/states';
import { ProjectImage } from '@/components/project';
import { useAuth } from '@/hooks/useAuth';
import { loginUrl, paths } from '@/routes/paths';
import { projectsApi } from '@/services/api';
import { qk } from '@/services/queryKeys';
import { isAppError, type EvidenceLink } from '@/types';
import { FIELD_LABEL, S } from '@/utils/strings';
import { InterestCta } from './components/InterestCta';
import styles from './ProjectDetails.module.css';

const KIND_LABEL: Record<EvidenceLink['kind'], string> = {
  github: 'Source code',
  report: 'Report',
  slides: 'Slides',
};

export default function ProjectDetails() {
  const { id = '' } = useParams();
  const { user, role } = useAuth();
  const loc = useLocation();
  const q = useQuery({
    queryKey: [...qk.projects.detail(id), user?.id ?? 'visitor'],
    queryFn: () => projectsApi.getPublicProject(id),
    retry: false,
  });

  if (q.isPending) return <LoadingState variant="page" />;

  if (q.isError) {
    const code = isAppError(q.error) ? q.error.code : undefined;
    if (code === 'FORBIDDEN') {
      return (
        <AccessDeniedState
          title="This project is not available to your account"
          message={
            role === 'visitor'
              ? 'The team shares this project only with signed-in users. Log in if you have an account, or browse public projects.'
              : 'The team has chosen who can see this project, and your account is not included. Nothing was changed.'
          }
          action={
            role === 'visitor' ? (
              <Link to={loginUrl(loc.pathname)} className={buttonStyles('primary')}>
                Log in
              </Link>
            ) : (
              <Link to={paths.home} className={buttonStyles('primary')}>
                Browse projects
              </Link>
            )
          }
        />
      );
    }
    if (code === 'NOT_FOUND') {
      return (
        <EmptyState
          headingLevel={1}
          title="We could not find this project"
          description="It may have been withdrawn or the link may be wrong."
          action={
            <Link to={paths.home} className={buttonStyles('primary')}>
              Browse projects
            </Link>
          }
        />
      );
    }
    return (
      <ErrorState
        headingLevel={1}
        error={q.error}
        onRetry={() => void q.refetch()}
        retrying={q.isRefetching}
      />
    );
  }

  const p = q.data;
  return (
    <div className="page">
      <PageHeader
        title={p.name}
        description={p.description}
        meta={
          <>
            <Badge tone="neutral" icon={null}>
              {FIELD_LABEL[p.field]}
            </Badge>
            <StatusBadge kind="readiness" value={p.readiness} />
            {p.verifiedBySupervisor && (
              <Badge tone="success" icon={<ShieldCheck size={14} aria-hidden="true" />}>
                {S.verifiedBySupervisor}
              </Badge>
            )}
          </>
        }
      />
      <p className={styles.byline}>
        Supervised by <strong>{p.supervisorName}</strong> · {p.department} · {p.academicYear}
      </p>

      <div className={styles.layout}>
        <article className={styles.content} aria-label={`About ${p.name}`}>
          <section aria-labelledby="problem" className={styles.lead}>
            <h2 id="problem">Problem</h2>
            <p>{p.problem}</p>
          </section>
          <section aria-labelledby="solution" className={styles.lead}>
            <h2 id="solution">Solution</h2>
            <p>{p.solution}</p>
          </section>
          <section aria-labelledby="results" className={styles.lead}>
            <h2 id="results">Results</h2>
            <dl className={styles.metrics}>
              {p.results.map((r) => (
                <div key={r.label} className={styles.metric}>
                  <dd className={styles.metricValue}>{r.value}</dd>
                  <dt className={styles.metricLabel}>{r.label}</dt>
                </div>
              ))}
            </dl>
          </section>

          <section aria-labelledby="tech">
            <h2 id="tech" className={styles.h2}>
              Technologies
            </h2>
            <ul className={styles.tech}>
              {p.technologies.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="images">
            <h2 id="images" className={styles.h2}>
              Images
            </h2>
            <ul className={styles.gallery}>
              {[0, 1, 2].map((i) => (
                <li key={i}>
                  <div
                    role="img"
                    aria-label={`Illustration ${i + 1} of 3 for ${p.name}`}
                    className={styles.shot}
                  >
                    <ProjectImage seed={p.id} variant={i} />
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <Accordion
            type="multiple"
            headingLevel={2}
            items={[
              {
                id: 'team',
                title: `Team (${p.team.length})`,
                content: (
                  <ul className={styles.team}>
                    {p.team.map((m) => (
                      <li key={m.name}>
                        {m.name}
                        {m.isLeader && <span className="caption"> · Team leader</span>}
                      </li>
                    ))}
                  </ul>
                ),
              },
              {
                id: 'evidence',
                title: 'Evidence and links',
                content:
                  p.evidence.length === 0 ? (
                    <p className="caption">The team has not shared any links for this project.</p>
                  ) : (
                    <ul className={styles.links}>
                      {p.evidence.map((e) => (
                        <li key={e.id}>
                          <a href={e.url} target="_blank" rel="noopener noreferrer">
                            {KIND_LABEL[e.kind]}: {e.label}
                            <ExternalLink size={14} aria-hidden="true" />
                            <span className="sr-only"> (opens in a new tab)</span>
                          </a>
                        </li>
                      ))}
                    </ul>
                  ),
              },
            ]}
          />
        </article>
        <InterestCta project={p} />
      </div>
    </div>
  );
}
