import { useQuery } from '@tanstack/react-query';
import { Accordion, ProgressBar } from '@/components/ui';
import { QueryState } from '@/components/states';
import { reportsApi } from '@/services/api';
import { qk } from '@/services/queryKeys';
import styles from '../Progress.module.css';

/** View only. Shares always add up to 100%. */
export function ParticipationTab({
  teamId,
  currentUserId,
}: {
  teamId: string;
  currentUserId: string;
}) {
  const q = useQuery({
    queryKey: qk.participation(teamId),
    queryFn: () => reportsApi.getParticipation(teamId),
  });
  return (
    <QueryState query={q} loading="cards">
      {(rows) => {
        const total = rows.reduce((s, r) => s + r.percent, 0);
        const equal = rows.length ? Math.round(100 / rows.length) : 0;
        return (
          <div className={styles.stack}>
            <p className={styles.muted}>
              Each person&apos;s share of the team&apos;s work so far. An equal share would be{' '}
              {equal}% each.
            </p>
            <ul className={styles.people}>
              {rows.map((r) => (
                <li key={r.studentId} className={styles.person}>
                  <ProgressBar
                    label={`${r.name} participation`}
                    value={r.percent}
                    valueText={`${r.name}${r.studentId === currentUserId ? ' (you)' : ''}: ${r.percent}%`}
                  />
                  <p className={styles.breakdown}>
                    {r.tasksDone} {r.tasksDone === 1 ? 'task' : 'tasks'} done ·{' '}
                    {r.explainedSubmissions} explained{' '}
                    {r.explainedSubmissions === 1 ? 'submission' : 'submissions'} · {r.messages}{' '}
                    {r.messages === 1 ? 'message' : 'messages'}
                  </p>
                </li>
              ))}
            </ul>
            <p className="caption">Total: {total}%</p>
            <Accordion
              type="multiple"
              headingLevel={2}
              items={[
                {
                  id: 'how',
                  title: 'How it is calculated',
                  content: (
                    <ul className={styles.taskList}>
                      <li>Each finished task counts 4 points.</li>
                      <li>
                        A finished task with a completion note (an explained submission) adds 2 more
                        points.
                      </li>
                      <li>Each message in the team chat counts 1 point.</li>
                      <li>
                        Everyone&apos;s points are turned into a share of 100, rounded so the total
                        is exactly 100%.
                      </li>
                    </ul>
                  ),
                },
                {
                  id: 'who',
                  title: 'Who sees what',
                  content: (
                    <p>
                      Your team and your supervising doctor can see these shares. Companies and
                      visitors never see them. This page is view only: nobody can edit the numbers.
                    </p>
                  ),
                },
              ]}
            />
          </div>
        );
      }}
    </QueryState>
  );
}
