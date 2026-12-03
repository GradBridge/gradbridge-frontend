// Generated once from the API table in README.md; edit freely, keep README.md in sync.
import type * as T from '@/types';
import { call, req } from './client';
import * as workspace from '../mock/workspace';
import type { TaskPatch } from '../mock/workspace';
export type { TaskPatch };

/** GET /teams/${teamId}/tasks */
export function listTasks(teamId: T.ID): Promise<T.Task[]> {
  return call(
    () => workspace.listTasks(teamId),
    () => req<T.Task[]>('GET', `/teams/${teamId}/tasks`),
  );
}

/** POST /teams/${teamId}/tasks */
export function createTask(teamId: T.ID, input: T.TaskInput): Promise<T.Task> {
  return call(
    () => workspace.createTask(teamId, input),
    () => req<T.Task>('POST', `/teams/${teamId}/tasks`, input),
  );
}

/** PATCH /tasks/${taskId} */
export function updateTask(taskId: T.ID, patch: TaskPatch): Promise<T.Task> {
  return call(
    () => workspace.updateTask(taskId, patch),
    () => req<T.Task>('PATCH', `/tasks/${taskId}`, patch),
  );
}

/** DELETE /tasks/${taskId} */
export function deleteTask(taskId: T.ID): Promise<void> {
  return call(
    () => {
      workspace.deleteTask(taskId);
    },
    () => req<void>('DELETE', `/tasks/${taskId}`),
  );
}
