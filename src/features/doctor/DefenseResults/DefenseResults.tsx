import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Gavel } from 'lucide-react';
import { Button, EmptyState, Table, type Column } from '@/components/ui';
import { PageHeader, StatusBadge } from '@/components/patterns';
import { QueryState } from '@/components/states';
import { RecordDefenseSheet, type DefenseTarget } from '@/components/defense';
import { doctorApi } from '@/services/api';
import { qk } from '@/services/queryKeys';
import type { TeamSummary } from '@/types';
import { formatDate } from '@/utils/format';
import styles from './DefenseResults.module.css';

type Result = Awaited<ReturnType<typeof doctorApi.listDefenseResults>>[number];

const resultColumns: Column<Result>[] = [
  { key: 'project', header: 'Project', mobileLabel: 'Project', rowHeader: true, render: (r) => r.projectName },
  { key: 'team', header: 'Team', mobileLabel: 'Team', render: (r) => r.teamName },
  { key: 'date', header: 'Date', mobileLabel: 'Date', render: (r) => formatDate(r.date) },
  { key: 'result', header: 'Result', mobileLabel: 'Result', render: (r) => <StatusBadge kind="defense" value={r.result} /> },
  { key: 'notes', header: 'Notes', mobileLabel: 'Notes', render: (r) => r.notes },
];

export default function DefenseResults() {
  const [target, setTarget] = useState<DefenseTarget | null>(null);
  const teams = useQuery({ queryKey: qk.doctor.teams, queryFn: doctorApi.listTeamSummaries });
  const results = useQuery({ queryKey: qk.doctor.defense, queryFn: doctorApi.listDefenseResults });

  const columns: Column<TeamSummary>[] = [
    { key: 'project', header: 'Project', mobileLabel: 'Project', rowHeader: true, render: (t) => t.projectName },
    { key: 'team', header: 'Team', mobileLabel: 'Team', render: (t) => t.teamName },
    { key: 'status', header: 'Status', mobileLabel: 'Status', render: (t) => <StatusBadge kind="project" value={t.projectStatus} /> },
  ];

  return (
    <div className="page">
      <PageHeader
        title="Defense results"
        description="Record the result once a team has defended its submitted project."
      />
      <section aria-labelledby="waiting" className={styles.section}>
        <h2 id="waiting">Waiting for a defense result</h2>
        <QueryState query={teams} loading="table">
          {(all) => {
            const rows = all.filter((t) => t.projectStatus === 'submitted');
            return (
              <Table
                caption="Submitted projects"
                columns={columns}
                rows={rows}
                rowKey={(t) => t.teamId}
                rowActions={(t) => (
                  <Button
                    variant="secondary"
                    onClick={() => setTarget({ projectId: t.projectId, projectName: t.projectName, teamName: t.teamName })}
                  >
                    Record defense
                    <span className="sr-only"> for {t.projectName}</span>
                  </Button>
                )}
                empty={
                  <EmptyState
                    icon={<Gavel size={28} />}
                    title="No submitted projects"
                    description="Projects appear here after the leader submits the final project."
                  />
                }
              />
            );
          }}
        </QueryState>
      </section>
      <section aria-labelledby="recorded" className={styles.section}>
        <h2 id="recorded">Recorded results</h2>
        <QueryState query={results} loading="table">
          {(rows) => (
            <Table
              caption="Recorded defense results"
              columns={resultColumns}
              rows={rows}
              rowKey={(r) => r.id}
              empty={<EmptyState title="No results recorded" description="Recorded defenses appear here." />}
            />
          )}
        </QueryState>
      </section>
      <RecordDefenseSheet target={target} onClose={() => setTarget(null)} />
    </div>
  );
}
