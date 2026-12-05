import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Building2 } from 'lucide-react';
import { Button, EmptyState, SegmentedControl, Table, type Column } from '@/components/ui';
import { PageHeader, StatusBadge } from '@/components/patterns';
import { ErrorState, LoadingState } from '@/components/states';
import { adminApi } from '@/services/api';
import { qk } from '@/services/queryKeys';
import type { CompanyRow, CompanyStatus } from '@/types';
import { ReviewSheet } from './ReviewSheet';

type Filter = 'unverified' | 'verified' | 'rejected' | 'all';
const FILTERS: Array<{ value: Filter; label: string }> = [
  { value: 'unverified', label: 'Waiting' },
  { value: 'verified', label: 'Verified' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'all', label: 'All' },
];
const isFilter = (v: string | null): v is Filter => FILTERS.some((f) => f.value === v);

export default function CompanyVerification() {
  const [params, setParams] = useSearchParams();
  const filter: Filter = isFilter(params.get('status'))
    ? (params.get('status') as Filter)
    : 'unverified';
  const status: CompanyStatus | undefined = filter === 'all' ? undefined : filter;
  const [reviewing, setReviewing] = useState<CompanyRow | null>(null);
  const client = useQueryClient();

  const result = useQuery({
    queryKey: qk.admin.companies(status),
    queryFn: () => adminApi.listCompanies(status),
  });

  const refresh = () => {
    void client.invalidateQueries({ queryKey: ['admin'] });
    void client.invalidateQueries({ queryKey: qk.stats });
  };

  const columns: Column<CompanyRow>[] = [
    { key: 'name', header: 'Company', rowHeader: true, render: (c) => c.name },
    { key: 'domain', header: 'Domain', render: (c) => c.domain },
    {
      key: 'status',
      header: 'Status',
      render: (c) => <StatusBadge kind="company" value={c.status} />,
    },
  ];

  return (
    <div className="page">
      <PageHeader
        title="Company verification"
        description="Only verified companies can show interest in projects and post challenges."
      />
      <SegmentedControl
        label="Show companies"
        value={filter}
        options={FILTERS}
        onChange={(v) => setParams(v === 'unverified' ? {} : { status: v }, { replace: true })}
      />

      <section aria-label="Companies">
        {result.isPending ? (
          <LoadingState variant="table" />
        ) : result.isError ? (
          <ErrorState
            error={result.error}
            onRetry={() => void result.refetch()}
            retrying={result.isRefetching}
          />
        ) : result.data.length === 0 ? (
          <EmptyState
            icon={<Building2 size={28} />}
            title={filter === 'unverified' ? 'No companies are waiting' : 'No companies here'}
            description={
              filter === 'unverified'
                ? 'When a company sends its details for verification, it appears here.'
                : 'No company has this status.'
            }
            action={
              filter !== 'all' ? (
                <Button
                  variant="primary"
                  onClick={() => setParams({ status: 'all' }, { replace: true })}
                >
                  Show all companies
                </Button>
              ) : undefined
            }
          />
        ) : (
          <Table
            caption="Companies"
            columns={columns}
            rows={result.data}
            rowKey={(c) => c.id}
            rowActions={(c) => (
              <Button
                variant={c.status === 'unverified' ? 'secondary' : 'tertiary'}
                onClick={() => setReviewing(c)}
                aria-label={`Review ${c.name}`}
              >
                Review
              </Button>
            )}
          />
        )}
      </section>

      <ReviewSheet company={reviewing} onClose={() => setReviewing(null)} onDecided={refresh} />
    </div>
  );
}
