import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Button, Textarea } from '@/components/ui';
import { useToast } from '@/hooks/useToast';
import { communicationApi } from '@/services/api';
import { qk } from '@/services/queryKeys';
import { isAppError, type Question } from '@/types';
import { formatDateTime } from '@/utils/format';
import styles from '../Communication.module.css';

export const statusText = (q: Question) => (q.status === 'answered' ? 'Answered' : 'Open');

/** One question with its answers and a reply box. Everyone on the team and the supervisor can read it. */
export function QuestionThread({
  question,
  teamId,
  showTitle,
}: {
  question: Question;
  teamId: string;
  showTitle: boolean;
}) {
  const qc = useQueryClient();
  const toast = useToast();
  const [reply, setReply] = useState('');
  const [error, setError] = useState<string>();

  const send = useMutation({
    mutationFn: () => communicationApi.answerQuestion(question.id, reply),
    onSuccess: () => {
      setReply('');
      void qc.invalidateQueries({ queryKey: qk.questions(teamId) });
      toast.success('Reply posted', 'Your team and supervisor can see it.');
    },
    onError: (e) =>
      setError(isAppError(e) ? e.message : 'We could not post your reply. Nothing was saved.'),
  });

  return (
    <div className={styles.thread}>
      {showTitle && <h2 className={styles.threadTitle}>{question.title}</h2>}
      <p className="caption">
        {statusText(question)} · Asked by {question.authorName} on{' '}
        {formatDateTime(question.createdAt)}
      </p>
      {question.body && <p className={styles.threadBody}>{question.body}</p>}

      <h3 className={styles.answersHeading}>Answers ({question.answers.length})</h3>
      {question.answers.length === 0 ? (
        <p className="caption">No answers yet. Your supervisor will be notified.</p>
      ) : (
        <ol className={styles.answers} aria-label={`Answers to ${question.title}`}>
          {question.answers.map((a) => (
            <li key={a.id} className={styles.answer}>
              <div className={styles.meta}>
                <strong>{a.authorName}</strong>
                <time dateTime={a.at} className="caption">
                  {formatDateTime(a.at)}
                </time>
              </div>
              <p className={styles.body}>{a.body}</p>
            </li>
          ))}
        </ol>
      )}

      <div className={styles.reply}>
        <Textarea
          label="Your reply"
          hint="Everyone on your team and your supervisor can read replies."
          rows={3}
          value={reply}
          error={error}
          onChange={(e) => {
            setReply(e.target.value);
            if (error) setError(undefined);
          }}
        />
        <div>
          <Button
            loading={send.isPending}
            onClick={() => {
              if (!reply.trim()) return setError('Write an answer first.');
              setError(undefined);
              send.mutate();
            }}
          >
            Post reply
          </Button>
        </div>
      </div>
    </div>
  );
}
