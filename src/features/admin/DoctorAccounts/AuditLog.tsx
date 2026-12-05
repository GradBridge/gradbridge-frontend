import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ScrollText } from 'lucide-react';
import { EmptyState, Pagination, Table, type Column } from '@/components/ui';
import { PageHeader } from '@/components/patterns';
import { ErrorState, LoadingState } from '@/components/states';
import { adminApi } from '@/services/api';
import { qk } from '@/services/queryKeys';
import { formatDateTime } from '@/utils/format';
import type { AuditEntry } from '@/types';

const PAGE_SIZE = 15;

const columns: Column<AuditEntry>[] = [
  {
    key: 'at',
    header: 'When',
    rowHeader: true,
    render: (a) => <time dateTime={a.at}>{formatDateTime(a.at)}</time>,
  },
  { key: 'who', header: 'Who', render: (a) => a.actorName },
  { key: 'what', header: 'What', render: (a) => a.action },
  { key: 'target', header: 'About', render: (a) => a.target },
];

/** Audit / Activity: who did what and when. Newest first. Read-only. */
export default function AuditLog() {
  const [page, setPage] = useState(1);
  const result = useQuery({ queryKey: qk.admin.audit, queryFn: () => adminApi.listAudit() });
  const all = result.data ?? [];
  const pages = Math.max(1, Math.ceil(all.length / PAGE_SIZE));
  const current = Math.min(page, pages);

  return (
    <div className="page">
      <PageHeader
        title="Audit / Activity"
        description="Every invitation and every decision made by the college, newest first."
        meta={
          result.data ? (
            <span>{all.length === 1 ? '1 entry' : `${all.length} entries`}</span>
          ) : undefined
        }
      />
      <section aria-label="Activity">
        {result.isPending ? (
          <LoadingState variant="table" />
        ) : result.isError ? (
          <ErrorState
            error={result.error}
            onRetry={() => void result.refetch()}
            retrying={result.isRefetching}
          />
        ) : all.length === 0 ? (
          <EmptyState
            icon={<ScrollText size={28} />}
            title="No activity yet"
            description="Invitations and decisions will be listed here."
          />
        ) : (
          <>
            <Table
              caption="Activity log"
              columns={columns}
              rows={all.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE)}
              rowKey={(a) => a.id}
            />
            <Pagination
              page={current}
              pageSize={PAGE_SIZE}
              total={all.length}
              onPageChange={setPage}
              label="Activity pages"
            />
          </>
        )}
      </section>
    </div>
  );
}
