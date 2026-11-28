import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { MessageCircleQuestion } from 'lucide-react';
import { Accordion, Button, EmptyState } from '@/components/ui';
import { DataList, MasterDetail, PageHeader } from '@/components/patterns';
import { QueryState } from '@/components/states';
import { communicationApi } from '@/services/api';
import { qk } from '@/services/queryKeys';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import type { Question } from '@/types';
import { formatDate } from '@/utils/format';
import { AskDialog } from './components/AskDialog';
import { CommunicationNav } from './components/CommunicationNav';
import { QuestionThread, statusText } from './components/QuestionThread';
import { WorkspaceGate } from './components/WorkspaceGate';
import styles from './Communication.module.css';

export default function QA() {
  return (
    <WorkspaceGate title="Questions and answers">
      {(ws) => <Board teamId={ws.team.id} />}
    </WorkspaceGate>
  );
}

function Board({ teamId }: { teamId: string }) {
  const [params, setParams] = useSearchParams();
  const [asking, setAsking] = useState(false);
  const mobile = useMediaQuery('(max-width: 599px)');
  const q = useQuery({
    queryKey: qk.questions(teamId),
    queryFn: () => communicationApi.listQuestions(teamId),
  });
  const selectedId = params.get('q');
  const select = (id: string | null) => setParams(id ? { q: id } : {}, { replace: false });

  const askButton = (variant: 'primary' | 'secondary' = 'primary') => (
    <Button variant={variant} onClick={() => setAsking(true)}>
      Ask a question
    </Button>
  );

  return (
    <div className="page">
      <QueryState
        query={q}
        loading="list"
        isEmpty={(d) => d.length === 0}
        empty={
          <>
            <PageHeader title="Questions and answers" />
            <CommunicationNav teamId={teamId} showUnread />
            <EmptyState
              icon={<MessageCircleQuestion size={28} />}
              title="No questions yet"
              description="Ask your supervisor anything about the project. The whole team sees the answers."
              action={askButton()}
            />
          </>
        }
      >
        {(list) => {
          const sel = list.find((x) => x.id === selectedId) ?? null;
          return (
            <>
              <PageHeader
                title="Questions and answers"
                description="Questions for your supervisor. Answers are visible to the whole team."
                action={askButton()}
              />
              <CommunicationNav teamId={teamId} showUnread />
              {mobile ? (
                <Accordion
                  type="single"
                  headingLevel={2}
                  items={list.map((x) => ({
                    id: x.id,
                    title: (
                      <span className={styles.qTitle}>
                        {x.title}
                        <span className="caption"> · {statusText(x)}</span>
                      </span>
                    ),
                    content: <QuestionThread question={x} teamId={teamId} showTitle={false} />,
                  }))}
                />
              ) : (
                <MasterDetail
                  hasSelection={!!sel}
                  onBack={() => select(null)}
                  backLabel="Back to questions"
                  list={
                    <DataList
                      label="Questions"
                      items={list.map(toItem)}
                      selectedId={sel?.id}
                      onSelect={select}
                    />
                  }
                  detail={
                    sel && <QuestionThread key={sel.id} question={sel} teamId={teamId} showTitle />
                  }
                  placeholder={<p className="caption">Select a question to read the answers.</p>}
                />
              )}
            </>
          );
        }}
      </QueryState>
      <AskDialog
        open={asking}
        onClose={() => setAsking(false)}
        teamId={teamId}
        onAsked={(x) => select(x.id)}
      />
    </div>
  );
}

const toItem = (x: Question) => ({
  id: x.id,
  title: x.title,
  subtitle: `${x.authorName} · ${formatDate(x.createdAt)}`,
  meta: <span className={styles.statusText}>{statusText(x)}</span>,
});
