import type { Phase, ProgressHealth, Task } from '@/types';
import { PHASES } from '@/types';

/** progress % = done tasks / all tasks (0 when there are no tasks). */
export function percent(done: number, total: number): number {
  return total === 0 ? 0 : Math.round((done / total) * 100);
}

export function progressOf(tasks: Task[]): number {
  return percent(tasks.filter((t) => t.status === 'done').length, tasks.length);
}

export function phaseProgress(
  tasks: Task[],
): Array<{ phase: Phase; percent: number; total: number; done: number }> {
  return PHASES.map((phase) => {
    const t = tasks.filter((x) => x.phase === phase);
    const done = t.filter((x) => x.status === 'done').length;
    return { phase, percent: percent(done, t.length), total: t.length, done };
  });
}

export function isOverdue(task: Task, now = new Date()): boolean {
  return task.status !== 'done' && new Date(task.dueDate).getTime() < now.getTime();
}

export function overdueCount(tasks: Task[], now = new Date()): number {
  return tasks.filter((t) => isOverdue(t, now)).length;
}

/** Share of the project timeline that has elapsed (0..100). */
export function plannedProgress(startDate: string, endDate: string, now = new Date()): number {
  const s = new Date(startDate).getTime();
  const e = new Date(endDate).getTime();
  if (e <= s) return 100;
  return Math.max(0, Math.min(100, Math.round(((now.getTime() - s) / (e - s)) * 100)));
}

/**
 * Health rule (single source of truth, used by every role):
 *  - late     : at least one open task is overdue, OR progress is more than 25 points behind plan
 *  - at_risk  : no overdue task, but progress is 10-25 points behind plan, or an open task is due within 3 days
 *  - on_track : otherwise
 */
export function healthOf(
  tasks: Task[],
  team: { startDate: string; endDate: string },
  now = new Date(),
): ProgressHealth {
  const behind = plannedProgress(team.startDate, team.endDate, now) - progressOf(tasks);
  if (overdueCount(tasks, now) >= 1 || behind > 25) return 'late';
  const soon = tasks.some((t) => {
    const ms = new Date(t.dueDate).getTime() - now.getTime();
    return t.status === 'todo' && ms >= 0 && ms <= 3 * 86400000;
  });
  if (behind > 10 || soon) return 'at_risk';
  return 'on_track';
}
