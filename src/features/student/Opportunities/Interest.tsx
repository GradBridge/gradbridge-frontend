import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Building2 } from 'lucide-react';
import { EmptyState } from '@/components/ui';
import { DataList, MasterDetail, PageHeader } from '@/components/patterns';
import { QueryState } from '@/components/states';
import { companiesApi } from '@/services/api';
import { qk } from '@/services/queryKeys';
import type { ContactRequestView } from '@/types';
import { formatDate } from '@/utils/format';
import { OpportunitiesNav } from './components/OpportunitiesNav';
import { RequestDetail, answerShort } from './components/RequestDetail';
import styles from './Opportunities.module.css';

export default function Interest() {
  const [params, setParams] = useSearchParams();
  const q = useQuery({
    queryKey: qk.contactRequests,
    queryFn: () => companiesApi.listContactRequests(),
  });
  const selectedId = params.get('request');
  const select = (id: string | null) => setParams(id ? { request: id } : {});

  return (
    <div className="page">
      <PageHeader
        title="Company interest"
        description="Companies that would like to talk to your team about a published project. Your answer goes to the college."
      />
      <OpportunitiesNav />
      <QueryState
        query={q}
        loading="list"
        isEmpty={(d: ContactRequestView[]) => d.length === 0}
        empty={
          <EmptyState
            icon={<Building2 size={28} />}
            title="No company has shown interest yet"
            description="Verified companies can ask to talk to your team once your project is published."
          />
        }
      >
        {(list: ContactRequestView[]) => {
          const sel = list.find((x) => x.id === selectedId) ?? null;
          return (
            <MasterDetail
              hasSelection={!!sel}
              onBack={() => select(null)}
              backLabel="Back to requests"
              list={
                <DataList
                  label="Interest requests"
                  items={list.map((x) => ({
                    id: x.id,
                    title: x.companyName,
                    subtitle: `${x.projectName} · ${formatDate(x.createdAt)}`,
                    meta: <span className={styles.statusText}>{answerShort(x)}</span>,
                  }))}
                  selectedId={sel?.id}
                  onSelect={select}
                />
              }
              detail={sel && <RequestDetail key={sel.id} request={sel} />}
              placeholder={<p className="caption">Select a request to read the message.</p>}
            />
          );
        }}
      </QueryState>
    </div>
  );
}
