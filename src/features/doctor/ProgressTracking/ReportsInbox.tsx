import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { FileText } from 'lucide-react';
import { EmptyState } from '@/components/ui';
import { DataList, MasterDetail, PageHeader } from '@/components/patterns';
import { QueryState } from '@/components/states';
import { reportsApi } from '@/services/api';
import { qk } from '@/services/queryKeys';
import { formatDate } from '@/utils/format';
import styles from './ProgressTracking.module.css';

type Row = Awaited<ReturnType<typeof reportsApi.listDoctorReports>>[number];

function ReportView({ r }: { r: Row }) {
  return (
    <article aria-labelledby="rep-title" className={styles.card}>
      <h2 id="rep-title">
        {r.teamName} · week of {formatDate(r.weekOf)}
      </h2>
      <p className="caption">
        {r.projectName} · sent {formatDate(r.sentAt)}
      </p>
      <h3>Completed this week</h3>
      <ul>
        {r.completed.map((c, i) => (
          <li key={i}>{c}</li>
        ))}
      </ul>
      <h3>Next week</h3>
      <p>{r.next || 'Nothing written.'}</p>
      <h3>Blockers</h3>
      <p>{r.blockers || 'No blockers reported.'}</p>
    </article>
  );
}

export default function ReportsInbox() {
  const qc = useQueryClient();
  const [params, setParams] = useSearchParams();
  const [selected, setSelected] = useState<string | null>(params.get('open'));
  const query = useQuery({ queryKey: qk.doctor.reports, queryFn: reportsApi.listDoctorReports });
  const markRead = useMutation({
    mutationFn: (id: string) => reportsApi.markReportRead(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: qk.doctor.reports });
      void qc.invalidateQueries({ queryKey: qk.doctor.teams });
    },
  });
  const open = (id: string | null) => {
    setSelected(id);
    setParams(id ? { open: id } : {}, { replace: true });
  };
  const current = query.data?.find((r) => r.id === selected);
  useEffect(() => {
    if (current && !current.readByDoctor) markRead.mutate(current.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current?.id]);

  return (
    <div className="page">
      <PageHeader
        title="Weekly reports"
        description="Reports from every team you supervise. Unread reports come first."
      />
      <QueryState
        query={query}
        loading="list"
        isEmpty={(d) => d.length === 0}
        empty={
          <EmptyState
            icon={<FileText size={28} />}
            title="No reports yet"
            description="Weekly reports sent by teams appear here."
          />
        }
      >
        {(rows) => {
          const sorted = [...rows].sort(
            (a, b) =>
              Number(a.readByDoctor) - Number(b.readByDoctor) || b.sentAt.localeCompare(a.sentAt),
          );
          return (
            <MasterDetail
              hasSelection={!!current}
              onBack={() => open(null)}
              list={
                <DataList
                  label="Weekly reports"
                  selectedId={selected}
                  onSelect={open}
                  items={sorted.map((r) => ({
                    id: r.id,
                    title: r.teamName,
                    subtitle: `${r.projectName} · ${formatDate(r.sentAt)}`,
                    meta: <span className="caption">{r.readByDoctor ? 'Read' : 'Unread'}</span>,
                  }))}
                />
              }
              detail={current && <ReportView r={current} />}
              placeholder={<p className="caption">Select a report to read it.</p>}
            />
          );
        }}
      </QueryState>
    </div>
  );
}
