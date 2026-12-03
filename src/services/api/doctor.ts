// Generated once from the API table in README.md; edit freely, keep README.md in sync.
import type * as T from '@/types';
import { call, req } from './client';
import * as lifecycle from '../mock/lifecycle';
import * as workspace from '../mock/workspace';
import type { DefenseInput } from '../mock/lifecycle';
export type { DefenseInput };

/** GET /doctor/supervision-requests */
export function listSupervisionRequests(): Promise<
  Array<
    T.SupervisionRequest & {
      projectName: string;
      teamName: string;
      leaderName: string;
      field: T.Field;
      description?: string;
    }
  >
> {
  return call(
    () => lifecycle.listSupervisionRequests(),
    () =>
      req<
        Array<
          T.SupervisionRequest & {
            projectName: string;
            teamName: string;
            leaderName: string;
            field: T.Field;
            description?: string;
          }
        >
      >('GET', `/doctor/supervision-requests`),
  );
}

/** POST /supervision-requests/${requestId}/decision */
export function decideSupervision(
  requestId: T.ID,
  accept: boolean,
  reason?: string,
): Promise<T.SupervisionRequest> {
  return call(
    () => lifecycle.decideSupervision(requestId, accept, reason),
    () =>
      req<T.SupervisionRequest>('POST', `/supervision-requests/${requestId}/decision`, {
        accept,
        reason,
      }),
  );
}

/** POST /projects/${projectId}/supervision-requests */
export function requestSupervisor(projectId: T.ID, doctorId: T.ID): Promise<T.SupervisionRequest> {
  return call(
    () => lifecycle.requestSupervisor(projectId, doctorId),
    () =>
      req<T.SupervisionRequest>('POST', `/projects/${projectId}/supervision-requests`, {
        doctorId,
      }),
  );
}

/** GET /doctor/teams */
export function listTeamSummaries(): Promise<T.TeamSummary[]> {
  return call(
    () => workspace.listTeamSummaries(),
    () => req<T.TeamSummary[]>('GET', `/doctor/teams`),
  );
}

/** GET /teams/${teamId}/summary */
export function getTeamSummary(teamId: T.ID): Promise<T.TeamSummary> {
  return call(
    () => workspace.getTeamSummary(teamId),
    () => req<T.TeamSummary>('GET', `/teams/${teamId}/summary`),
  );
}

/** GET /meetings */
export function listMeetings(
  teamId?: T.ID,
): Promise<Array<T.Meeting & { teamName: string; projectName: string }>> {
  return call(
    () => workspace.listMeetings(teamId),
    () =>
      req<Array<T.Meeting & { teamName: string; projectName: string }>>('GET', `/meetings`, {
        teamId,
      }),
  );
}

/** PUT /teams/${teamId}/meeting */
export function saveMeeting(teamId: T.ID, input: T.MeetingInput): Promise<T.Meeting> {
  return call(
    () => workspace.saveMeeting(teamId, input),
    () => req<T.Meeting>('PUT', `/teams/${teamId}/meeting`, input),
  );
}

/** GET /reviews */
export function listReviews(): Promise<T.ReviewItem[]> {
  return call(
    () => lifecycle.listReviews(),
    () => req<T.ReviewItem[]>('GET', `/reviews`),
  );
}

/** POST /projects/${projectId}/review */
export function decideReview(
  projectId: T.ID,
  decision: 'approved' | 'rejected',
  reason?: string,
): Promise<T.Project> {
  return call(
    () => lifecycle.decideReview(projectId, decision, reason),
    () => req<T.Project>('POST', `/projects/${projectId}/review`, { decision, reason }),
  );
}

/** POST /projects/${projectId}/defense */
export function recordDefense(projectId: T.ID, input: DefenseInput): Promise<T.DefenseResult> {
  return call(
    () => lifecycle.recordDefense(projectId, input),
    () => req<T.DefenseResult>('POST', `/projects/${projectId}/defense`, input),
  );
}

/** GET /defense-results */
export function listDefenseResults(): Promise<
  Array<T.DefenseResult & { projectName: string; teamName: string }>
> {
  return call(
    () => lifecycle.listDefenseResults(),
    () =>
      req<Array<T.DefenseResult & { projectName: string; teamName: string }>>(
        'GET',
        `/defense-results`,
      ),
  );
}
