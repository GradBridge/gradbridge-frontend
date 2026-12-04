import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { FolderKanban } from 'lucide-react';
import { Button, EmptyState, Pagination, Select, Table, type Column } from '@/components/ui';
import {
  FilterBar,
  PageHeader,
  StatusBadge,
  statusLabel,
  type FilterChip,
} from '@/components/patterns';
import { ErrorState, LoadingState } from '@/components/states';
import { adminApi } from '@/services/api';
import { qk } from '@/services/queryKeys';
import { paths } from '@/routes/paths';
import { S } from '@/utils/strings';
import type { AdminProjectRow, ProjectStatus } from '@/types';
import { RecordDefenseSheet } from './components/RecordDefenseSheet';
import styles from './Projects.module.css';

const PAGE_SIZE = 8;
/** Lifecycle order, so the filter reads like the journey of a project. */
const STATUSES: ProjectStatus[] = [
  'in_progress',
  'submitted',
  'defended',
  'pending_approval',
  'published',
  'rejected',
  'withdrawn',
];
const isStatus = (v: string | null): v is ProjectStatus =>
  !!v && (STATUSES as string[]).includes(v);

export default function Projects() {
  const [params, setParams] = useSearchParams();
  const status = isStatus(params.get('status'))
    ? (params.get('status') as ProjectStatus)
    : undefined;
  const page = Math.max(1, Number(params.get('page')) || 1);
  const [recording, setRecording] = useState<AdminProjectRow | null>(null);
  const client = useQueryClient();

  const result = useQuery({
    queryKey: qk.admin.projects,
    queryFn: () => adminApi.listAllProjects(),
  });

  const update = (patch: Record<string, string | undefined>) =>
    setParams(
      (cur) => {
        const next = new URLSearchParams(cur);
        for (const [k, v] of Object.entries(patch)) {
          if (v) next.set(k, v);
          else next.delete(k);
        }
        if (!('page' in patch)) next.delete('page');
        return next;
      },
      { replace: true },
    );

  // Counts are taken from the full list, so every option shows the same number as the dashboard.
  const counts = useMemo(() => {
    const c = Object.fromEntries(STATUSES.map((s) => [s, 0])) as Record<ProjectStatus, number>;
    result.data?.forEach((p) => {
      c[p.status] += 1;
    });
    return c;
  }, [result.data]);

  const all = result.data ?? [];
  const filtered = status ? all.filter((p) => p.status === status) : all;
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const rows = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  const chips: FilterChip[] = status
    ? [
        {
          id: 'status',
          label: `Status: ${statusLabel('project', status)}`,
          onRemove: () => update({ status: undefined }),
        },
      ]
    : [];

  const columns: Column<AdminProjectRow>[] = [
    {
      key: 'name',
      header: 'Project',
      rowHeader: true,
      render: (p) =>
        p.status === 'published' ? <Link to={paths.project(p.id)}>{p.name}</Link> : p.name,
    },
    { key: 'team', header: 'Team', render: (p) => p.teamName },
    { key: 'supervisor', header: 'Supervisor', render: (p) => p.supervisorName },
    { key: 'department', header: 'Department', render: (p) => p.department },
    {
      key: 'status',
      header: 'Status',
      render: (p) => <StatusBadge kind="project" value={p.status} />,
    },
    {
      key: 'privacy',
      header: 'Visibility',
      render: (p) => <StatusBadge kind="privacy" value={p.privacy} />,
    },
  ];

  return (
    <div className="page">
      <PageHeader
        title="Projects"
        description="Every project, at every stage. Only the college sees the ones that are not published."
      />
      <FilterBar
        chips={chips}
        onReset={chips.length ? () => setParams({}, { replace: true }) : undefined}
        resultCount={
          result.data
            ? filtered.length === 1
              ? '1 project'
              : `${filtered.length} projects`
            : undefined
        }
      >
        <Select
          label="Status"
          value={status ?? ''}
          onChange={(e) => update({ status: e.target.value || undefined })}
          className={styles.status}
        >
          <option value="">{`All statuses (${all.length})`}</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {`${statusLabel('project', s)} (${counts[s]})`}
            </option>
          ))}
        </Select>
      </FilterBar>

      <section aria-label="Projects" aria-busy={result.isFetching}>
        {result.isPending ? (
          <LoadingState variant="table" />
        ) : result.isError ? (
          <ErrorState
            error={result.error}
            onRetry={() => void result.refetch()}
            retrying={result.isRefetching}
          />
        ) : filtered.length === 0 ? (
          status ? (
            <EmptyState
              icon={<FolderKanban size={28} />}
              title="No projects with this status"
              description="Projects move here as teams reach this stage."
              action={
                <Button variant="primary" onClick={() => setParams({}, { replace: true })}>
                  {S.resetFilters}
                </Button>
              }
            />
          ) : (
            <EmptyState
              icon={<FolderKanban size={28} />}
              title="No projects yet"
              description="Projects appear here as soon as a team creates one."
            />
          )
        ) : (
          <>
            <Table
              caption="Projects"
              columns={columns}
              rows={rows}
              rowKey={(p) => p.id}
              rowActions={(p) =>
                p.status === 'submitted' ? (
                  <Button
                    onClick={() => setRecording(p)}
                    aria-label={`Record defense for ${p.name}`}
                  >
                    Record defense
                  </Button>
                ) : null
              }
            />
            <Pagination
              page={current}
              pageSize={PAGE_SIZE}
              total={filtered.length}
              onPageChange={(p) => update({ page: p > 1 ? String(p) : undefined })}
              label="Projects pages"
              className={styles.pager}
            />
          </>
        )}
      </section>

      <RecordDefenseSheet
        project={recording}
        onClose={() => setRecording(null)}
        onRecorded={() => {
          void client.invalidateQueries({ queryKey: ['admin'] });
          void client.invalidateQueries({ queryKey: qk.stats });
          void client.invalidateQueries({ queryKey: qk.doctor.defense });
        }}
      />
    </div>
  );
}
