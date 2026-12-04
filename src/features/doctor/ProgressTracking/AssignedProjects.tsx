import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Users } from 'lucide-react';
import { EmptyState, ProgressBar, Table, buttonStyles, type Column } from '@/components/ui';
import { PageHeader, StatusBadge } from '@/components/patterns';
import { QueryState } from '@/components/states';
import { doctorApi } from '@/services/api';
import { qk } from '@/services/queryKeys';
import type { TeamSummary } from '@/types';
import { formatDate } from '@/utils/format';
import { paths } from '@/routes/paths';
import { HEALTH_TONE } from './health';

const columns: Column<TeamSummary>[] = [
  {
    key: 'team',
    header: 'Team',
    mobileLabel: 'Team',
    rowHeader: true,
    render: (t) => (
      <Link to={paths.doctor.team(t.teamId)} className="link-target">
        {t.teamName}
      </Link>
    ),
  },
  { key: 'project', header: 'Project', mobileLabel: 'Project', render: (t) => t.projectName },
  {
    key: 'progress',
    header: 'Progress',
    mobileLabel: 'Progress',
    render: (t) => (
      <ProgressBar
        value={t.progress}
        label={`${t.teamName} progress`}
        tone={HEALTH_TONE[t.health]}
      />
    ),
  },
  {
    key: 'health',
    header: 'Health',
    mobileLabel: 'Health',
    render: (t) => <StatusBadge kind="health" value={t.health} />,
  },
  {
    key: 'last',
    header: 'Last report',
    mobileLabel: 'Last report',
    render: (t) => (t.lastReportAt ? formatDate(t.lastReportAt) : 'No report yet'),
  },
];

export default function AssignedProjects() {
  const query = useQuery({ queryKey: qk.doctor.teams, queryFn: doctorApi.listTeamSummaries });
  return (
    <div className="page">
      <PageHeader
        title="Assigned projects"
        description="Teams you supervise. This area is read-only: you follow progress, the team does the work."
      />
      <QueryState
        query={query}
        loading="table"
        isEmpty={(d) => d.length === 0}
        empty={
          <EmptyState
            icon={<Users size={28} />}
            title="No assigned projects"
            description="Accept a supervision request to follow a team."
            action={
              <Link to={paths.doctor.requests} className={buttonStyles('primary')}>
                Open requests
              </Link>
            }
          />
        }
      >
        {(rows) => (
          <Table
            caption="Assigned projects"
            columns={columns}
            rows={rows}
            rowKey={(r) => r.teamId}
          />
        )}
      </QueryState>
    </div>
  );
}
