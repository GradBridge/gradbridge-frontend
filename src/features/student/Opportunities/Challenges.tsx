import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Lightbulb } from 'lucide-react';
import { Button, Card, EmptyState } from '@/components/ui';
import { DataList, MasterDetail, PageHeader } from '@/components/patterns';
import { QueryState } from '@/components/states';
import { challengesApi } from '@/services/api';
import type { ChallengeView } from '@/services/api/challenges';
import { qk } from '@/services/queryKeys';
import { formatDate } from '@/utils/format';
import { ChallengeDetail, ClosedNotice, closesText } from './components/ChallengeDetail';
import { OpportunitiesNav } from './components/OpportunitiesNav';
import styles from './Opportunities.module.css';

export default function Challenges() {
  const [params, setParams] = useSearchParams();
  const q = useQuery({
    queryKey: qk.challenges.public,
    queryFn: () => challengesApi.listPublicChallenges(),
  });
  const selectedId = params.get('challenge');
  const select = (id: string | null) => setParams(id ? { challenge: id } : {});

  return (
    <div className="page">
      <PageHeader
        title="Open challenges"
        description="Real problems posted by verified companies. Your team leader can send one proposal per challenge."
      />
      <OpportunitiesNav />
      <QueryState
        query={q}
        loading="list"
        isEmpty={(d: ChallengeView[]) => d.length === 0 && !selectedId}
        empty={
          <EmptyState
            icon={<Lightbulb size={28} />}
            title="No open challenges right now"
            description="New challenges appear here after the college approves them."
          />
        }
      >
        {(list: ChallengeView[]) => {
          const sel = list.find((x) => x.id === selectedId) ?? null;
          // a challenge that left the open list (deadline passed) is shown as Closed, never with a form
          const vanished = !!selectedId && !sel;
          if (list.length === 0 && vanished)
            return (
              <Card>
                <div className={styles.detail}>
                  <ClosedNotice />
                  <p className="caption">There are no other open challenges right now.</p>
                  <div>
                    <Button onClick={() => select(null)}>Back to challenges</Button>
                  </div>
                </div>
              </Card>
            );
          return (
            <MasterDetail
              hasSelection={!!sel || vanished}
              onBack={() => select(null)}
              backLabel="Back to challenges"
              list={
                <DataList
                  label="Open challenges"
                  items={list.map((x) => ({
                    id: x.id,
                    title: x.title,
                    subtitle: `${x.companyName} · closes ${formatDate(x.deadline)}`,
                    meta: <span className={styles.statusText}>{closesText(x)}</span>,
                  }))}
                  selectedId={sel?.id}
                  onSelect={select}
                />
              }
              detail={
                sel ? (
                  <ChallengeDetail key={sel.id} challenge={sel} />
                ) : vanished ? (
                  <Card>
                    <ClosedNotice />
                  </Card>
                ) : null
              }
              placeholder={
                <p className="caption">Select a challenge to read it and send a proposal.</p>
              }
            />
          );
        }}
      </QueryState>
    </div>
  );
}
