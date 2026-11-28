import { format } from 'date-fns';
import { Accordion, ProgressBar } from '@/components/ui';
import { PHASES, type Task } from '@/types';
import { percent } from '@/utils/progress';
import { statusText } from './taskText';
import styles from '../Progress.module.css';

interface Props {
  tasks: Task[];
  nameOf: (id: string | null) => string;
  /** Timeline on phones: also show start and due dates. */
  showDates?: boolean;
}

/** Six phases, each with its percentage and an expandable list of its tasks. */
export function PhaseList({ tasks, nameOf, showDates = false }: Props) {
  const now = new Date();
  return (
    <ol className={styles.phases}>
      {PHASES.map((phase) => {
        const inPhase = tasks.filter((t) => t.phase === phase);
        const done = inPhase.filter((t) => t.status === 'done').length;
        const pct = percent(done, inPhase.length);
        return (
          <li key={phase} className={styles.phase}>
            <h2 className={styles.phaseTitle}>{phase}</h2>
            <ProgressBar
              label={`${phase} progress`}
              value={pct}
              valueText={`${pct}% (${done} of ${inPhase.length} tasks)`}
            />
            {inPhase.length === 0 ? (
              <p className={styles.muted}>No tasks in this phase yet.</p>
            ) : (
              <Accordion
                headingLevel={3}
                items={[
                  {
                    id: phase,
                    title: `${phase} tasks (${inPhase.length})`,
                    content: (
                      <ul className={styles.taskList}>
                        {inPhase.map((t) => (
                          <li key={t.id}>
                            <strong>{t.title}</strong>
                            <span className={styles.muted}>
                              {' '}
                              · {statusText(t, now)} · {nameOf(t.assigneeId)}
                              {showDates &&
                                ` · ${format(new Date(t.startDate), 'd MMM')} to ${format(new Date(t.dueDate), 'd MMM yyyy')}`}
                            </span>
                          </li>
                        ))}
                      </ul>
                    ),
                  },
                ]}
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}
