import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Users as UsersIcon } from 'lucide-react';
import {
  Avatar,
  Button,
  EmptyState,
  Pagination,
  Select,
  Table,
  type Column,
} from '@/components/ui';
import { FilterBar, PageHeader, StatusBadge, type FilterChip } from '@/components/patterns';
import { ErrorState, LoadingState } from '@/components/states';
import { useDebounce } from '@/hooks/useDebounce';
import { adminApi } from '@/services/api';
import { qk } from '@/services/queryKeys';
import { S } from '@/utils/strings';
import { formatDate } from '@/utils/format';
import type { Role, UserRow } from '@/types';
import styles from './Users.module.css';

const PAGE_SIZE = 8;

type AccountRole = Exclude<Role, 'visitor'>;
const ROLES: AccountRole[] = ['student', 'doctor', 'company', 'admin'];
const ROLE_LABEL: Record<AccountRole, string> = {
  student: 'Student',
  doctor: 'Doctor',
  company: 'Company',
  admin: 'College admin',
};
const isRole = (v: string | null): v is AccountRole => !!v && (ROLES as string[]).includes(v);

/** Where the person belongs: department for students and doctors, company for company accounts. */
const affiliation = (u: UserRow) => u.department ?? u.companyName ?? '—';

export default function Users() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const role = isRole(params.get('role')) ? (params.get('role') as AccountRole) : undefined;
  const page = Math.max(1, Number(params.get('page')) || 1);

  // The URL holds the filters; the search box keeps its own text and syncs to it after a pause.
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
        if (!('page' in patch)) next.delete('page');
        return next;
      },
      { replace: true },
    );
  useEffect(() => {
    if (debounced.trim() !== q) update({ q: debounced.trim() || undefined });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);
  useEffect(() => setText(q), [q]);

  const filters = useMemo(() => ({ q: q || undefined, role }), [q, role]);
  const result = useQuery({
    queryKey: qk.admin.users(filters),
    queryFn: () => adminApi.listUsers(filters),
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
    ...(role
      ? [
          {
            id: 'role',
            label: `Role: ${ROLE_LABEL[role]}`,
            onRemove: () => update({ role: undefined }),
          },
        ]
      : []),
  ];
  const reset = () => {
    setText('');
    setParams({}, { replace: true });
  };

  const columns: Column<UserRow>[] = [
    {
      key: 'name',
      header: 'Name',
      rowHeader: true,
      render: (u) => (
        <span className={styles.person}>
          <Avatar name={u.name} size="sm" decorative />
          <span>{u.name}</span>
        </span>
      ),
    },
    {
      key: 'email',
      header: 'Email',
      render: (u) => <span className={styles.email}>{u.email}</span>,
    },
    { key: 'role', header: 'Role', render: (u) => ROLE_LABEL[u.role as AccountRole] ?? u.role },
    { key: 'where', header: 'Department / company', render: affiliation },
    {
      key: 'status',
      header: 'Status',
      render: (u) => <StatusBadge kind="user" value={u.status} />,
    },
    { key: 'joined', header: 'Joined', render: (u) => formatDate(u.createdAt) },
  ];

  const all = result.data ?? [];
  const pages = Math.max(1, Math.ceil(all.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const rows = all.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  const total = result.data?.length;

  return (
    <div className="page">
      <PageHeader
        title="Users"
        description="Every account on the platform. Company verification and doctor invitations have their own pages."
      />
      <FilterBar
        search={{
          value: text,
          onChange: setText,
          label: 'Search users',
          placeholder: 'Name or email',
        }}
        chips={chips}
        onReset={chips.length ? reset : undefined}
        resultCount={total === undefined ? undefined : total === 1 ? '1 user' : `${total} users`}
      >
        <Select
          label="Role"
          value={role ?? ''}
          onChange={(e) => update({ role: e.target.value || undefined })}
          className={styles.role}
        >
          <option value="">All roles</option>
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {ROLE_LABEL[r]}
            </option>
          ))}
        </Select>
      </FilterBar>

      <section aria-label="Accounts" aria-busy={result.isFetching}>
        {result.isPending ? (
          <LoadingState variant="table" />
        ) : result.isError ? (
          <ErrorState
            error={result.error}
            onRetry={() => void result.refetch()}
            retrying={result.isRefetching}
          />
        ) : all.length === 0 ? (
          chips.length > 0 ? (
            <EmptyState
              icon={<UsersIcon size={28} />}
              title="No users match"
              description="Try a different name or email, or choose another role."
              action={
                <Button variant="primary" onClick={reset}>
                  {S.resetFilters}
                </Button>
              }
            />
          ) : (
            <EmptyState
              icon={<UsersIcon size={28} />}
              title="No accounts yet"
              description="Accounts appear here as people register or are invited."
            />
          )
        ) : (
          <>
            <Table caption="Accounts" columns={columns} rows={rows} rowKey={(u) => u.id} />
            <Pagination
              page={current}
              pageSize={PAGE_SIZE}
              total={all.length}
              onPageChange={(p) => update({ page: p > 1 ? String(p) : undefined })}
              label="Users pages"
              className={styles.pager}
            />
          </>
        )}
      </section>
    </div>
  );
}
