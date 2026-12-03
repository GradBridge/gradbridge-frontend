import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { Button, EmptyState, Input, Pagination, SegmentedControl, Select } from '@/components/ui';
import { FilterBar, type FilterChip } from '@/components/patterns';
import { ErrorState, LoadingState } from '@/components/states';
import { ProjectCard } from '@/components/project';
import { useAuth } from '@/hooks/useAuth';
import { useDebounce } from '@/hooks/useDebounce';
import { projectsApi } from '@/services/api';
import { qk } from '@/services/queryKeys';
import { FIELDS, READINESS, type Field, type ProjectQuery, type Readiness } from '@/types';
import { FIELD_LABEL, READINESS_LABEL, S } from '@/utils/strings';
import styles from './Home.module.css';

const PAGE_SIZE = 6;

const isField = (v: string | null): v is Field => !!v && (FIELDS as string[]).includes(v);
const isReadiness = (v: string | null): v is Readiness =>
  !!v && (READINESS as string[]).includes(v);

export default function Home() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();

  // URL is the source of truth for filters; the search box keeps its own text and syncs (debounced).
  const q = params.get('q') ?? '';
  const field = isField(params.get('field')) ? (params.get('field') as Field) : undefined;
  const readiness = isReadiness(params.get('readiness'))
    ? (params.get('readiness') as Readiness)
    : undefined;
  const page = Math.max(1, Number(params.get('page')) || 1);

  const [text, setText] = useState(q);
  const debounced = useDebounce(text, 300);
  const update = (patch: Record<string, string | undefined>) =>
    setParams(
      (cur) => {
        const next = new URLSearchParams(cur);
        for (const [k, v] of Object.entries(patch)) {
          if (v) next.set(k, v);
          else next.delete(k);
        }
        if (!('page' in patch)) next.delete('page'); // any filter change goes back to page 1
        return next;
      },
      { replace: true },
    );

  useEffect(() => {
    if (debounced.trim() !== q) update({ q: debounced.trim() || undefined });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);
  // browser back/forward changes the URL: reflect it in the box
  useEffect(() => setText(q), [q]);

  const query: ProjectQuery = useMemo(
    () => ({ q: q || undefined, field, readiness, page, pageSize: PAGE_SIZE }),
    [q, field, readiness, page],
  );
  const result = useQuery({
    queryKey: [...qk.projects.list(query), user?.id ?? 'visitor'],
    queryFn: () => projectsApi.listProjects(query),
    placeholderData: keepPreviousData,
  });

  const chips: FilterChip[] = [
    ...(q
      ? [
          {
            id: 'q',
            label: `Search: ${q}`,
            onRemove: () => {
              setText('');
              update({ q: undefined });
            },
          },
        ]
      : []),
    ...(field
      ? [
          {
            id: 'field',
            label: `Field: ${FIELD_LABEL[field]}`,
            onRemove: () => update({ field: undefined }),
          },
        ]
      : []),
    ...(readiness
      ? [
          {
            id: 'readiness',
            label: `Readiness: ${READINESS_LABEL[readiness]}`,
            onRemove: () => update({ readiness: undefined }),
          },
        ]
      : []),
  ];
  const reset = () => {
    setText('');
    setParams({}, { replace: true });
  };
  const total = result.data?.total;

  return (
    <div className="page">
      <section aria-labelledby="hero" className={styles.hero}>
        <h1 id="hero" className={styles.title}>
          {S.promise}
        </h1>
        <p className={styles.trust}>
          Every project here was built by a graduating team, defended in front of its supervisor and
          approved by a doctor before it was published.
        </p>
        <div className={styles.search}>
          <Input
            type="search"
            label="Search by problem"
            hint="Describe a problem, for example “long waits at clinics”, or a technology."
            prefixIcon={<Search size={20} />}
            placeholder="e.g. long clinic waits"
            value={text}
            onChange={(e) => setText(e.target.value)}
            autoComplete="off"
            className={styles.searchInput}
          />
        </div>
        <div className={styles.filters}>
          <SegmentedControl
            label="Filter by field"
            value={field ?? 'all'}
            onChange={(v) => update({ field: v === 'all' ? undefined : v })}
            options={[
              { value: 'all', label: 'All fields' },
              ...FIELDS.map((f) => ({ value: f, label: FIELD_LABEL[f] })),
            ]}
          />
          <Select
            label="Readiness"
            value={readiness ?? ''}
            onChange={(e) => update({ readiness: e.target.value || undefined })}
            className={styles.readiness}
          >
            <option value="">Any readiness</option>
            {READINESS.map((r) => (
              <option key={r} value={r}>
                {READINESS_LABEL[r]}
              </option>
            ))}
          </Select>
        </div>
      </section>

      <section aria-labelledby="results" aria-busy={result.isFetching}>
        <h2 id="results" className="sr-only">
          Published projects
        </h2>
        <FilterBar
          chips={chips}
          onReset={chips.length ? reset : undefined}
          resultCount={
            total === undefined ? undefined : total === 1 ? '1 project' : `${total} projects`
          }
        />
        <div className={styles.results}>
          {result.isPending ? (
            <LoadingState variant="cards" />
          ) : result.isError ? (
            <ErrorState
              error={result.error}
              onRetry={() => void result.refetch()}
              retrying={result.isRefetching}
            />
          ) : result.data.items.length === 0 ? (
            chips.length > 0 ? (
              <EmptyState
                title="No projects match"
                description="Try a different problem, or remove a filter."
                action={
                  <Button variant="primary" onClick={reset}>
                    {S.resetFilters}
                  </Button>
                }
              />
            ) : (
              <EmptyState
                title="No projects published yet"
                description="Published graduation projects will appear here."
              />
            )
          ) : (
            <>
              <ul className={`grid-cards ${styles.grid}`}>
                {result.data.items.map((p) => (
                  <li key={p.id}>
                    <ProjectCard project={p} />
                  </li>
                ))}
              </ul>
              <Pagination
                className={styles.pager}
                page={result.data.page}
                pageSize={result.data.pageSize}
                total={result.data.total}
                label="Project pages"
                onPageChange={(p) => update({ page: p > 1 ? String(p) : undefined })}
              />
            </>
          )}
        </div>
      </section>
    </div>
  );
}
