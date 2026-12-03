// Generated once from the API table in README.md; edit freely, keep README.md in sync.
import type * as T from '@/types';
import { call, req } from './client';
import * as opportunities from '../mock/opportunities';
import type { ChallengeView } from '../mock/opportunities';
export type { ChallengeView };

/** GET /challenges */
export function listPublicChallenges(): Promise<ChallengeView[]> {
  return call(
    () => opportunities.listPublicChallenges(),
    () => req<ChallengeView[]>('GET', `/challenges`),
  );
}

/** GET /challenges/${id} */
export function getPublicChallenge(id: T.ID): Promise<ChallengeView> {
  return call(
    () => opportunities.getPublicChallenge(id),
    () => req<ChallengeView>('GET', `/challenges/${id}`),
  );
}

/** GET /company/challenges */
export function listMyChallenges(): Promise<ChallengeView[]> {
  return call(
    () => opportunities.listMyChallenges(),
    () => req<ChallengeView[]>('GET', `/company/challenges`),
  );
}

/** POST /challenges */
export function createChallenge(input: {
  title: string;
  description: string;
  deadline: string;
}): Promise<ChallengeView> {
  return call(
    () => opportunities.createChallenge(input),
    () => req<ChallengeView>('POST', `/challenges`, input),
  );
}

/** POST /challenges/${id}/review */
export function reviewChallenge(
  id: T.ID,
  approve: boolean,
  reason?: string,
): Promise<ChallengeView> {
  return call(
    () => opportunities.reviewChallenge(id, approve, reason),
    () => req<ChallengeView>('POST', `/challenges/${id}/review`, { approve, reason }),
  );
}

/** POST /challenges/${id}/close */
export function closeChallenge(id: T.ID): Promise<ChallengeView> {
  return call(
    () => opportunities.closeChallenge(id),
    () => req<ChallengeView>('POST', `/challenges/${id}/close`),
  );
}

/** POST /challenges/${challengeId}/proposals */
export function submitProposal(
  challengeId: T.ID,
  input: { text: string; projectId?: T.ID },
): Promise<T.Proposal> {
  return call(
    () => opportunities.submitProposal(challengeId, input),
    () => req<T.Proposal>('POST', `/challenges/${challengeId}/proposals`, input),
  );
}

/** GET /challenges/${challengeId}/proposals */
export function listProposals(challengeId: T.ID): Promise<T.Proposal[]> {
  return call(
    () => opportunities.listProposals(challengeId),
    () => req<T.Proposal[]>('GET', `/challenges/${challengeId}/proposals`),
  );
}

/** GET /student/proposals */
export function listMyProposals(): Promise<Array<T.Proposal & { challengeTitle: string }>> {
  return call(
    () => opportunities.listMyProposals(),
    () => req<Array<T.Proposal & { challengeTitle: string }>>('GET', `/student/proposals`),
  );
}
