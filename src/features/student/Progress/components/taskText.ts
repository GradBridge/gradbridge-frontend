import type { Task } from '@/types';
import { isOverdue } from '@/utils/progress';

/** The status of a task written as words, so nothing depends on colour. */
export function statusText(t: Task, now = new Date()): string {
  if (t.status === 'done') return t.isLate ? 'Done late' : 'Done';
  if (isOverdue(t, now)) return 'Overdue';
  return t.status === 'in_progress' ? 'In progress' : 'To do';
}
