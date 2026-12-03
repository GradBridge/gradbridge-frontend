import { format } from 'date-fns';
import { PHASES, type Task } from '@/types';
import { percent } from '@/utils/progress';
import { statusText } from './taskText';
import styles from '../Progress.module.css';

const DAY = 86400000;

interface Props {
  tasks: Task[];
  nameOf: (id: string | null) => string;
}

/**
 * Hand-built Gantt: phases are groups of rows, each task is a bar between its start and due date.
 * Every bar carries its status as text and a different fill pattern, and a "Today" line crosses
 * the chart, so it reads without colour. It scrolls inside its own container.
 */
export function Gantt({ tasks, nameOf }: Props) {
  const now = new Date();
  const stamps = tasks.flatMap((t) => [
    new Date(t.startDate).getTime(),
    new Date(t.dueDate).getTime(),
  ]);
  const min = Math.min(...stamps, now.getTime()) - 2 * DAY;
  const max = Math.max(...stamps, now.getTime()) + 2 * DAY;
  const span = max - min || DAY;
  const at = (ms: number) => Math.min(100, Math.max(0, ((ms - min) / span) * 100));

  const months: { label: string; left: number }[] = [];
  for (let d = new Date(min); d.getTime() <= max;) {
    const first = new Date(d.getFullYear(), d.getMonth(), 1);
    if (first.getTime() >= min)
      months.push({ label: format(first, 'MMM yyyy'), left: at(first.getTime()) });
    d = new Date(d.getFullYear(), d.getMonth() + 1, 1);
  }

  return (
    <>
      <p className="caption">
        Every bar is labelled with its status and dates. Solid = done, striped = in progress,
        outlined = to do, dashed = overdue.
      </p>
      <div
        className={styles.gantt}
        role="region"
        aria-label="Project timeline, scrolls sideways"
        // keyboard users must be able to focus this scroll area to scroll it sideways
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        tabIndex={0}
      >
        <div className={styles.chart}>
          <div className={styles.axis}>
            <span className={styles.axisLabel}>Phase and task</span>
            <span className={styles.track}>
              {months.map((m) => (
                <span key={m.label} className={styles.tick} style={{ left: `${m.left}%` }}>
                  {m.label}
                </span>
              ))}
            </span>
          </div>
          <div className={styles.todayLayer} aria-hidden="true">
            <span className={styles.todayLine} style={{ left: `${at(now.getTime())}%` }}>
              <span className={styles.todayText}>Today</span>
            </span>
          </div>
          <ol className={styles.groups}>
            {PHASES.map((phase) => {
              const inPhase = tasks.filter((t) => t.phase === phase);
              const done = inPhase.filter((t) => t.status === 'done').length;
              return (
                <li key={phase} className={styles.group}>
                  <h2 className={styles.groupTitle}>
                    {phase} · {percent(done, inPhase.length)}%
                  </h2>
                  {inPhase.length === 0 && (
                    <p className={styles.ganttEmpty}>No tasks in this phase.</p>
                  )}
                  <ul className={styles.rows}>
                    {inPhase.map((t) => {
                      const start = at(new Date(t.startDate).getTime());
                      const end = at(new Date(t.dueDate).getTime());
                      const width = Math.max(end - start, 1.2);
                      const status = statusText(t, now);
                      const range = `${format(new Date(t.startDate), 'd MMM')} to ${format(new Date(t.dueDate), 'd MMM')}`;
                      const labelBefore = start + width > 62;
                      return (
                        <li key={t.id} className={styles.row}>
                          <span className={styles.rowLabel}>
                            <span>{t.title}</span>
                            <span className={styles.rowWho}>{nameOf(t.assigneeId)}</span>
                          </span>
                          <span className={styles.track}>
                            <span
                              className={styles.bar}
                              data-status={status}
                              style={{ left: `${start}%`, width: `${width}%` }}
                              aria-hidden="true"
                            />
                            <span
                              className={styles.barText}
                              style={
                                labelBefore
                                  ? { right: `${100 - start + 0.5}%`, textAlign: 'right' }
                                  : { left: `${start + width + 0.5}%` }
                              }
                            >
                              {status}, {range}
                            </span>
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </>
  );
}
