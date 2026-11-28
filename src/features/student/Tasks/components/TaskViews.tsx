import { Badge, Button, Table, type Column } from '@/components/ui';
import { StatusBadge } from '@/components/patterns';
import type { Task } from '@/types';
import { formatDate } from '@/utils/format';
import { isOverdue } from '@/utils/progress';
import { STATUSES, canUpdate } from './taskUtils';
import styles from '../Tasks.module.css';

interface ViewProps {
  tasks: Task[];
  nameOf: (id: string | null) => string;
  userId: string;
  isLeader: boolean;
  onUpdate: (t: Task) => void;
}

/** "Overdue" while open and past due; "Late" once it was finished after the due date. */
function Flags({ task }: { task: Task }) {
  if (task.status === 'done') return task.isLate ? <Badge tone="warning">Late</Badge> : null;
  return isOverdue(task) ? <Badge tone="danger">Overdue</Badge> : null;
}

export function TaskBoard({ tasks, nameOf, userId, isLeader, onUpdate }: ViewProps) {
  return (
    <div className={styles.board}>
      {STATUSES.map((s) => {
        const col = tasks.filter((t) => t.status === s.value);
        const headId = `col-${s.value}`;
        return (
          <section key={s.value} aria-labelledby={headId} className={styles.column}>
            <h2 id={headId} className={styles.colTitle}>
              {s.label} ({col.length})
            </h2>
            {col.length === 0 ? (
              <p className={styles.muted}>No tasks here.</p>
            ) : (
              <ul className={styles.cards}>
                {col.map((t) => (
                  <li key={t.id} className={styles.card}>
                    <h3 className={styles.cardTitle}>{t.title}</h3>
                    <p className={styles.meta}>
                      {t.phase} · {nameOf(t.assigneeId)}
                    </p>
                    <p className={styles.meta}>Due {formatDate(t.dueDate)}</p>
                    {t.status === 'done' && t.completionNote && (
                      <p className={styles.note}>Note: {t.completionNote}</p>
                    )}
                    <div className={styles.cardFoot}>
                      <Flags task={t} />
                      {canUpdate(t, userId, isLeader) && (
                        <Button aria-label={`Update ${t.title}`} onClick={() => onUpdate(t)}>
                          Update
                        </Button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}

export function TaskList({ tasks, nameOf, userId, isLeader, onUpdate }: ViewProps) {
  const columns: Column<Task>[] = [
    { key: 'title', header: 'Task', rowHeader: true, render: (t) => t.title },
    { key: 'phase', header: 'Phase', render: (t) => t.phase },
    { key: 'who', header: 'Assigned to', render: (t) => nameOf(t.assigneeId) },
    { key: 'due', header: 'Due', render: (t) => formatDate(t.dueDate) },
    {
      key: 'status',
      header: 'Status',
      render: (t) => (
        <span className={styles.flags}>
          <StatusBadge kind="task" value={t.status} />
          <Flags task={t} />
        </span>
      ),
    },
  ];
  return (
    <Table
      caption="All team tasks"
      columns={columns}
      rows={tasks}
      rowKey={(t) => t.id}
      actionsHeader="Task actions"
      rowActions={(t) =>
        canUpdate(t, userId, isLeader) ? (
          <Button aria-label={`Update ${t.title}`} onClick={() => onUpdate(t)}>
            Update
          </Button>
        ) : null
      }
    />
  );
}
