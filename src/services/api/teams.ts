// Generated once from the API table in README.md; edit freely, keep README.md in sync.
import type * as T from '@/types';
import { call, req } from './client';
import * as teams from '../mock/teams';
import type { CreateProjectInput } from '../mock/teams';
export type { CreateProjectInput };

/** GET /me/workspace */
export function getMyWorkspace(): Promise<T.Workspace> {
  return call(
    () => teams.getMyWorkspace(),
    () => req<T.Workspace>('GET', `/me/workspace`),
  );
}

/** GET /teams/${teamId} */
export function getTeam(teamId: T.ID): Promise<T.TeamDetail> {
  return call(
    () => teams.getTeam(teamId),
    () => req<T.TeamDetail>('GET', `/teams/${teamId}`),
  );
}

/** POST /projects */
export function createProject(
  input: CreateProjectInput,
): Promise<{ project: T.Project; team: T.TeamDetail }> {
  return call(
    () => teams.createProject(input),
    () => req<{ project: T.Project; team: T.TeamDetail }>('POST', `/projects`, input),
  );
}

/** POST /teams/join */
export function joinTeam(code: string): Promise<{ teamName: string }> {
  return call(
    () => teams.joinTeam(code),
    () => req<{ teamName: string }>('POST', `/teams/join`, { code }),
  );
}

/** POST /memberships/${membershipId}/decision */
export function decideJoinRequest(membershipId: T.ID, accept: boolean): Promise<T.TeamDetail> {
  return call(
    () => teams.decideJoinRequest(membershipId, accept),
    () => req<T.TeamDetail>('POST', `/memberships/${membershipId}/decision`, { accept }),
  );
}

/** DELETE /memberships/${membershipId} */
export function removeMember(membershipId: T.ID): Promise<T.TeamDetail> {
  return call(
    () => teams.removeMember(membershipId),
    () => req<T.TeamDetail>('DELETE', `/memberships/${membershipId}`),
  );
}

/** POST /memberships/${membershipId}/make-leader */
export function makeLeader(membershipId: T.ID): Promise<T.TeamDetail> {
  return call(
    () => teams.makeLeader(membershipId),
    () => req<T.TeamDetail>('POST', `/memberships/${membershipId}/make-leader`),
  );
}

/** POST /teams/${teamId}/join-code/renew */
export function renewJoinCode(teamId: T.ID): Promise<T.JoinCode> {
  return call(
    () => teams.renewJoinCode(teamId),
    () => req<T.JoinCode>('POST', `/teams/${teamId}/join-code/renew`),
  );
}

/** PATCH /teams/${teamId}/join-code */
export function setJoinCodeDisabled(teamId: T.ID, disabled: boolean): Promise<T.JoinCode> {
  return call(
    () => teams.setJoinCodeDisabled(teamId, disabled),
    () => req<T.JoinCode>('PATCH', `/teams/${teamId}/join-code`, { disabled }),
  );
}

/** POST /teams/leave */
export function leaveTeam(): Promise<void> {
  return call(
    () => {
      teams.leaveTeam();
    },
    () => req<void>('POST', `/teams/leave`),
  );
}

/** GET /supervisors */
export function listAvailableSupervisors(): Promise<
  Array<{ id: T.ID; name: string; department: T.Department }>
> {
  return call(
    () => teams.listAvailableSupervisors(),
    () => req<Array<{ id: T.ID; name: string; department: T.Department }>>('GET', `/supervisors`),
  );
}
