import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Inbox } from 'lucide-react';
import { Alert, Button, EmptyState, Textarea } from '@/components/ui';
import { ConfirmDialog, DataList, MasterDetail, PageHeader, StatusBadge } from '@/components/patterns';
import { QueryState } from '@/components/states';
import { useToast } from '@/hooks/useToast';
import { doctorApi, teamsApi } from '@/services/api';
import { qk } from '@/services/queryKeys';
import { isAppError } from '@/types';
import { formatDate } from '@/utils/format';
import styles from './SupervisionRequests.module.css';

type Row = Awaited<ReturnType<typeof doctorApi.listSupervisionRequests>>[number];

function Detail({ row }: { row: Row }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [declining, setDeclining] = useState(false);
  const [reason, setReason] = useState('');
  const team = useQuery({ queryKey: qk.team(row.teamId), queryFn: () => teamsApi.getTeam(row.teamId) });

  const refresh = () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: qk.doctor.requests }),
      qc.invalidateQueries({ queryKey: qk.doctor.teams }),
      qc.invalidateQueries({ queryKey: qk.workspace }),
    ]);

  const accept = useMutation({
    mutationFn: () => doctorApi.decideSupervision(row.id, true),
    onSuccess: async () => {
      await refresh();
      toast.success('Request accepted', `${row.projectName} is now under Assigned Projects. The team was notified.`);
    },
    onError: (e) => toast.error('Could not accept', isAppError(e) ? e.message : 'Nothing was changed.'),
  });

  const pending = row.status === 'pending';
  const members = team.data?.members.filter((m) => m.state === 'active') ?? [];

  return (
    <article aria-labelledby="req-title" className={styles.detail}>
      <header>
        <h2 id="req-title">{row.projectName}</h2>
        <p className="caption">
          {row.teamName} · {row.field} · requested {formatDate(row.createdAt)}
        </p>
        <StatusBadge kind="supervision" value={row.status} />
      </header>
      {row.description && <p>{row.description}</p>}
      <section aria-labelledby="req-team">
        <h3 id="req-team">Team members</h3>
        {team.isPending ? (
          <p className="caption">Loading members…</p>
        ) : (
          <ul className={styles.members}>
            {members.map((m) => (
              <li key={m.id}>
                {m.name}
                {m.isLeader && <span className="caption"> · Leader</span>}
              </li>
            ))}
          </ul>
        )}
        <p className="caption">Leader: {row.leaderName}</p>
      </section>
      {pending ? (
        <div className={styles.actions}>
          <Button variant="primary" onClick={() => accept.mutate()} loading={accept.isPending}>
            Accept
          </Button>
          <Button variant="secondary" onClick={() => setDeclining(true)}>
            Decline
          </Button>
        </div>
      ) : (
        <Alert tone={row.status === 'accepted' ? 'success' : 'info'}>
          {row.status === 'accepted'
            ? 'You supervise this team. It appears under Assigned Projects.'
            : 'You declined this request.'}
        </Alert>
      )}
      <ConfirmDialog
        open={declining}
        onClose={() => setDeclining(false)}
        title="Decline this supervision request?"
        description="The team is notified with your reason and can choose another supervisor."
        confirmLabel="Decline request"
        destructive
        confirmDisabled={!reason.trim()}
        onConfirm={async () => {
          await doctorApi.decideSupervision(row.id, false, reason.trim());
          await refresh();
          setReason('');
          toast.success('Request declined');
        }}
      >
        <Textarea
          label="Reason"
          required
          hint="Required. A short sentence is enough."
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
      </ConfirmDialog>
    </article>
  );
}

export default function SupervisionRequests() {
  const [selected, setSelected] = useState<string | null>(null);
  const query = useQuery({ queryKey: qk.doctor.requests, queryFn: doctorApi.listSupervisionRequests });
  return (
    <div className="page">
      <PageHeader
        title="Supervision requests"
        description="Teams that asked you to supervise their graduation project."
      />
      <QueryState
        query={query}
        loading="list"
        isEmpty={(d) => d.length === 0}
        empty={
          <EmptyState
            icon={<Inbox size={28} />}
            title="No supervision requests"
            description="New requests from student teams will appear here."
          />
        }
      >
        {(rows) => {
          const row = rows.find((r) => r.id === selected) ?? null;
          return (
            <MasterDetail
              hasSelection={!!row}
              onBack={() => setSelected(null)}
              list={
                <DataList
                  label="Supervision requests"
                  selectedId={selected}
                  onSelect={setSelected}
                  items={rows.map((r) => ({
                    id: r.id,
                    title: r.projectName,
                    subtitle: `${r.teamName} · ${r.leaderName}`,
                    meta: <StatusBadge kind="supervision" value={r.status} />,
                  }))}
                />
              }
              detail={row && <Detail key={row.id} row={row} />}
              placeholder={<p className="caption">Select a request to review it.</p>}
            />
          );
        }}
      </QueryState>
    </div>
  );
}
