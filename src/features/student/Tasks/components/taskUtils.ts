import type { Task, TaskStatus } from '@/types';

export const STATUSES: { value: TaskStatus; label: string }[] = [
  { value: 'todo', label: 'To do' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'done', label: 'Done' },
];

/** Only the leader, or the person a task is assigned to, may update it. */
export const canUpdate = (t: Task, userId: string, isLeader: boolean) =>
  isLeader || t.assigneeId === userId;

/** The `YYYY-MM-DD` of a date, in local time (what `<input type="date">` uses). */
export const toDateInput = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
