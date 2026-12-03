import { useState, type ReactNode } from 'react';
import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Bookmark } from 'lucide-react';
import { Alert, Button, Card, Checkbox, EmptyState, buttonStyles } from '@/components/ui';
import { PageHeader, StatusBadge } from '@/components/patterns';
import { ErrorState, LoadingState } from '@/components/states';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { useToast } from '@/hooks/useToast';
import { companiesApi, projectsApi } from '@/services/api';
import { qk } from '@/services/queryKeys';
import type { ContactRequestView, PublicProject } from '@/types';
import { PRIVACY_LABEL, READINESS_LABEL } from '@/utils/strings';
import { paths } from '@/routes/paths';
import styles from './SavedProjects.module.css';

const MAX_COMPARE = 3;

/** The attributes of the comparison, in ONE fixed order for every project. */
const ROWS: Array<{
  key: string;
  label: string;
  value: (p: PublicProject, req?: ContactRequestView) => ReactNode;
}> = [
  { key: 'field', label: 'Field', value: (p) => p.field },
  { key: 'readiness', label: 'Readiness', value: (p) => READINESS_LABEL[p.readiness] },
  { key: 'tech', label: 'Technologies', value: (p) => p.technologies.join(', ') || 'None listed' },
  { key: 'supervisor', label: 'Supervisor', value: (p) => p.supervisorName },
  {
    key: 'results',
    label: 'Results',
    value: (p) => p.results.map((r) => `${r.label}: ${r.value}`).join(' · ') || 'None listed',
  },
  { key: 'privacy', label: 'Privacy level', value: (p) => PRIVACY_LABEL[p.privacy] },
  {
    key: 'request',
    label: 'Status of my request',
    value: (_p, r) => (r ? <StatusBadge kind="contact" value={r.status} /> : 'No request yet'),
  },
];

function CompareView({
  projects,
  requests,
}: {
  projects: PublicProject[];
  requests: ContactRequestView[];
}) {
  const mobile = useMediaQuery('(max-width: 599px)');
  const reqOf = (p: PublicProject) => requests.find((r) => r.projectId === p.id);
  if (mobile) {
    return (
      <ul className={styles.stack}>
        {projects.map((p) => (
          <li key={p.id}>
            <Card header={<Link to={paths.project(p.id)}>{p.name}</Link>}>
              <dl className={styles.dl}>
                {ROWS.map((row) => (
                  <div key={row.key}>
                    <dt>{row.label}</dt>
                    <dd>{row.value(p, reqOf(p))}</dd>
                  </div>
                ))}
              </dl>
            </Card>
          </li>
        ))}
      </ul>
    );
  }
  return (
    <div className={styles.scroll}>
      <table className={styles.compare}>
        <caption className="sr-only">Comparison of selected projects</caption>
        <thead>
          <tr>
            <td />
            {projects.map((p) => (
              <th key={p.id} scope="col">
                <Link to={paths.project(p.id)}>{p.name}</Link>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ROWS.map((row) => (
            <tr key={row.key}>
              <th scope="row">{row.label}</th>
              {projects.map((p) => (
                <td key={p.id}>{row.value(p, reqOf(p))}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function SavedProjects() {
  const qc = useQueryClient();
  const toast = useToast();
  const [picked, setPicked] = useState<string[]>([]);
  const [comparing, setComparing] = useState(false);
  const [limitMsg, setLimitMsg] = useState('');

  const saved = useQuery({ queryKey: qk.saved, queryFn: companiesApi.listSavedProjectIds });
  const requests = useQuery({
    queryKey: qk.contactRequests,
    queryFn: companiesApi.listContactRequests,
  });
  const details = useQueries({
    queries: (saved.data ?? []).map((id) => ({
      queryKey: qk.projects.detail(id),
      queryFn: () => projectsApi.getPublicProject(id),
    })),
  });
  const remove = useMutation({
    mutationFn: (id: string) => companiesApi.toggleSavedProject(id),
    onSuccess: async (_r, id) => {
      setPicked((p) => p.filter((x) => x !== id));
      await qc.invalidateQueries({ queryKey: qk.saved });
      toast.success('Removed from your shortlist');
    },
    onError: () => toast.error('Could not update your shortlist', 'Nothing was changed.'),
  });

  const toggle = (id: string, on: boolean) => {
    if (!on) {
      setLimitMsg('');
      setPicked((p) => p.filter((x) => x !== id));
    } else if (picked.length >= MAX_COMPARE) {
      setLimitMsg(`You can compare at most ${MAX_COMPARE} projects. Deselect one first.`);
    } else {
      setLimitMsg('');
      setPicked((p) => [...p, id]);
    }
    setComparing(false);
  };

  if (saved.isPending) return <LoadingState variant="cards" />;
  if (saved.isError) return <ErrorState error={saved.error} onRetry={() => void saved.refetch()} />;

  const projects = details.map((q) => q.data).filter((p): p is PublicProject => !!p);
  const chosen = picked
    .map((id) => projects.find((p) => p.id === id))
    .filter((p): p is PublicProject => !!p);

  return (
    <div className="page">
      <PageHeader
        title="Saved projects"
        description="Your shortlist. Pick two or three projects to compare them side by side."
        action={
          <Button variant="primary" disabled={chosen.length < 2} onClick={() => setComparing(true)}>
            Compare selected ({chosen.length})
          </Button>
        }
      />
      <p className="caption" aria-live="polite">
        {chosen.length < 2
          ? 'Select at least 2 projects to compare.'
          : `${chosen.length} selected (maximum ${MAX_COMPARE}).`}
      </p>
      {limitMsg && <Alert tone="warning">{limitMsg}</Alert>}

      {saved.data.length === 0 ? (
        <EmptyState
          icon={<Bookmark size={28} />}
          title="No saved projects"
          description="Save projects from the project pages to build a shortlist."
          action={
            <Link to={paths.home} className={buttonStyles('primary')}>
              Browse projects
            </Link>
          }
        />
      ) : (
        <ul className={styles.stack}>
          {saved.data.map((id, i) => {
            const q = details[i];
            const p = q?.data;
            return (
              <li key={id}>
                <Card>
                  <div className={styles.rowCard}>
                    {p ? (
                      <>
                        <Checkbox
                          label={<span>Compare {p.name}</span>}
                          checked={picked.includes(id)}
                          onChange={(e) => toggle(id, e.target.checked)}
                        />
                        <span className="caption">
                          {p.field} · {READINESS_LABEL[p.readiness]} · supervised by{' '}
                          {p.supervisorName}
                        </span>
                        <span className={styles.rowActions}>
                          <Link to={paths.project(id)} className={buttonStyles('secondary')}>
                            View<span className="sr-only"> {p.name}</span>
                          </Link>
                          <Button
                            variant="tertiary"
                            loading={remove.isPending && remove.variables === id}
                            onClick={() => remove.mutate(id)}
                          >
                            Remove<span className="sr-only"> {p.name} from shortlist</span>
                          </Button>
                        </span>
                      </>
                    ) : q?.isError ? (
                      <>
                        <span>This project is no longer available.</span>
                        <Button variant="tertiary" onClick={() => remove.mutate(id)}>
                          Remove from shortlist
                        </Button>
                      </>
                    ) : (
                      <span className="caption">Loading…</span>
                    )}
                  </div>
                </Card>
              </li>
            );
          })}
        </ul>
      )}

      {comparing && chosen.length >= 2 && (
        <section aria-labelledby="cmp-h">
          <h2 id="cmp-h">Comparison</h2>
          <CompareView projects={chosen} requests={requests.data ?? []} />
        </section>
      )}
    </div>
  );
}
