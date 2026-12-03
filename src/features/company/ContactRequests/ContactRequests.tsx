import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Inbox } from 'lucide-react';
import {
  Alert,
  Button,
  EmptyState,
  Sheet,
  Stepper,
  Table,
  buttonStyles,
  type Column,
} from '@/components/ui';
import { PageHeader, StatusBadge } from '@/components/patterns';
import { QueryState } from '@/components/states';
import { companiesApi } from '@/services/api';
import { qk } from '@/services/queryKeys';
import type { ContactRequestView } from '@/types';
import { formatDate } from '@/utils/format';
import { paths } from '@/routes/paths';
import { REQUEST_STEPS, requestProgress } from './progress';
import styles from './ContactRequests.module.css';

const columns: Column<ContactRequestView>[] = [
  {
    key: 'project',
    header: 'Project',
    mobileLabel: 'Project',
    rowHeader: true,
    render: (r) => (
      <Link to={paths.project(r.projectId)} className="link-target">
        {r.projectName}
      </Link>
    ),
  },
  { key: 'sent', header: 'Sent', mobileLabel: 'Sent', render: (r) => formatDate(r.createdAt) },
  {
    key: 'status',
    header: 'Status',
    mobileLabel: 'Status',
    render: (r) => <StatusBadge kind="contact" value={r.status} />,
  },
  {
    key: 'next',
    header: 'Who acts next',
    mobileLabel: 'Who acts next',
    render: (r) => requestProgress(r.status).next,
  },
];

export default function ContactRequests() {
  const [open, setOpen] = useState<ContactRequestView | null>(null);
  const query = useQuery({
    queryKey: qk.contactRequests,
    queryFn: companiesApi.listContactRequests,
    refetchOnMount: 'always',
  });
  const prog = open ? requestProgress(open.status) : null;

  return (
    <div className="page">
      <PageHeader
        title="Applications / Requests"
        description="Every time you show interest, the college asks the team for you. You always see who must act next."
      />
      <QueryState
        query={query}
        loading="table"
        isEmpty={(d) => d.length === 0}
        empty={
          <EmptyState
            icon={<Inbox size={28} />}
            title="No contact requests yet"
            description="Open a published project and choose “I'm interested” to start one."
            action={
              <Link to={paths.home} className={buttonStyles('primary')}>
                Browse projects
              </Link>
            }
          />
        }
      >
        {(rows) => (
          <Table
            caption="Contact requests"
            columns={columns}
            rows={rows}
            rowKey={(r) => r.id}
            rowActions={(r) => (
              <Button variant="secondary" onClick={() => setOpen(r)}>
                View progress<span className="sr-only"> for {r.projectName}</span>
              </Button>
            )}
          />
        )}
      </QueryState>

      <Sheet
        open={!!open}
        onClose={() => setOpen(null)}
        title={open ? `Progress: ${open.projectName}` : 'Progress'}
        footer={<Button onClick={() => setOpen(null)}>Close</Button>}
      >
        {open && prog && (
          <div className={styles.body}>
            <Stepper label="Request progress" steps={REQUEST_STEPS} current={prog.current} />
            <Alert
              tone={prog.closed ? 'info' : open.status === 'approved' ? 'success' : 'info'}
              title={prog.closed ? 'Request closed' : `Next: ${prog.next}`}
            >
              {prog.message}
            </Alert>
            <p className="caption">Your message: {open.message}</p>
          </div>
        )}
      </Sheet>
    </div>
  );
}
