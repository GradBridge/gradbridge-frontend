import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { UserPlus, Stethoscope } from 'lucide-react';
import { Button, EmptyState, Table, type Column } from '@/components/ui';
import { PageHeader, StatusBadge } from '@/components/patterns';
import { ErrorState, LoadingState } from '@/components/states';
import { adminApi } from '@/services/api';
import { qk } from '@/services/queryKeys';
import { paths } from '@/routes/paths';
import type { UserRow } from '@/types';
import { InviteSheet } from './InviteSheet';
import styles from './DoctorAccounts.module.css';

const FILTER = { role: 'doctor' } as const;

export default function DoctorAccounts() {
  const [inviting, setInviting] = useState(false);
  const client = useQueryClient();
  const result = useQuery({
    queryKey: qk.admin.users(FILTER),
    queryFn: () => adminApi.listUsers(FILTER),
  });

  const refresh = () => {
    void client.invalidateQueries({ queryKey: ['admin'] });
    void client.invalidateQueries({ queryKey: qk.stats });
  };

  const columns: Column<UserRow>[] = [
    { key: 'name', header: 'Doctor', rowHeader: true, render: (d) => d.name },
    {
      key: 'email',
      header: 'Email',
      render: (d) => <span className={styles.email}>{d.email}</span>,
    },
    { key: 'department', header: 'Department', render: (d) => d.department ?? '—' },
    {
      key: 'status',
      header: 'Status',
      render: (d) => (
        <span className={styles.status}>
          <StatusBadge kind="user" value={d.status} />
          {d.status === 'invited' && <span className="caption">Waiting for first sign-in</span>}
        </span>
      ),
    },
  ];

  const pending = result.data?.filter((d) => d.status === 'invited').length ?? 0;
  const inviteButton = (
    <Button
      variant="primary"
      leftIcon={<UserPlus size={18} aria-hidden="true" />}
      onClick={() => setInviting(true)}
    >
      Invite doctor
    </Button>
  );

  return (
    <div className="page">
      <PageHeader
        title="Doctor accounts"
        description="Doctors are invited by the college; they cannot register themselves."
        action={inviteButton}
        meta={
          pending > 0 ? (
            <span>{pending === 1 ? '1 invitation pending' : `${pending} invitations pending`}</span>
          ) : undefined
        }
      />

      <section aria-label="Doctors">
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
            icon={<Stethoscope size={28} />}
            title="No doctors yet"
            description="Invite a doctor so teams can ask for supervision."
            action={inviteButton}
          />
        ) : (
          <Table caption="Doctors" columns={columns} rows={result.data} rowKey={(d) => d.id} />
        )}
      </section>

      <p className="caption">
        Every invitation is written to{' '}
        <Link to={paths.admin.audit} className={`${styles.link} link-target`}>
          Audit / Activity
        </Link>
        .
      </p>

      <InviteSheet open={inviting} onClose={() => setInviting(false)} onInvited={refresh} />
    </div>
  );
}
