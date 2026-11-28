import { useQuery } from '@tanstack/react-query';
import { Alert, Card } from '@/components/ui';
import { PageHeader } from '@/components/patterns';
import { ErrorState, LoadingState } from '@/components/states';
import { reportsApi } from '@/services/api';
import { qk } from '@/services/queryKeys';
import { PreviousReports } from './components/PreviousReports';
import { ReportForm } from './components/ReportForm';
import { WorkspaceGate } from './components/WorkspaceGate';
import styles from './WeeklyReports.module.css';

export default function WeeklyReports() {
  return (
    <WorkspaceGate title="Weekly report">
      {({ team, project, isLeader }) => <Page ws={{ team, project, isLeader }} />}
    </WorkspaceGate>
  );
}

function Page({
  ws: { team, project, isLeader },
}: {
  ws: Parameters<Parameters<typeof WorkspaceGate>[0]['children']>[0];
}) {
  const reports = useQuery({
    queryKey: qk.weeklyReports(team.id),
    queryFn: () => reportsApi.listWeeklyReports(team.id),
  });
  const open = project.status === 'in_progress';

  return (
    <div className="page">
      <PageHeader
        title="Weekly report"
        description={`${team.name} · ${project.name}. Your supervisor, ${team.supervisorName}, reads this report.`}
      />

      {isLeader && open && <ReportForm team={team} />}
      {isLeader && !open && (
        <Alert tone="info" title="Weekly reports are closed">
          Your project is no longer in progress, so there is nothing more to report.
        </Alert>
      )}
      {!isLeader && (
        <Alert tone="info" title="Only your team leader sends the weekly report">
          You can read the reports that were already sent. Tell your leader what you finished so it
          appears in the next one.
        </Alert>
      )}

      <section aria-labelledby="prev" className={styles.section}>
        <h2 id="prev">Previous reports</h2>
        {reports.isPending ? (
          <LoadingState variant="list" />
        ) : reports.isError ? (
          <ErrorState error={reports.error} onRetry={() => void reports.refetch()} />
        ) : reports.data.length === 0 ? (
          <Card>
            <p className={styles.quiet}>
              No reports yet.{' '}
              {isLeader && open ? 'Your first one will appear here after you send it.' : ''}
            </p>
          </Card>
        ) : (
          <PreviousReports reports={reports.data} />
        )}
      </section>
    </div>
  );
}
