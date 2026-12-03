// Generated once from the API table in README.md; edit freely, keep README.md in sync.
import type * as T from '@/types';
import { call, req } from './client';
import * as opportunities from '../mock/opportunities';
import * as platform from '../mock/platform';

/** GET /contact-requests */
export function listContactRequests(): Promise<T.ContactRequestView[]> {
  return call(
    () => opportunities.listContactRequests(),
    () => req<T.ContactRequestView[]>('GET', `/contact-requests`),
  );
}

/** POST /contact-requests */
export function createContactRequest(
  projectId: T.ID,
  message: string,
): Promise<T.ContactRequestView> {
  return call(
    () => opportunities.createContactRequest(projectId, message),
    () => req<T.ContactRequestView>('POST', `/contact-requests`, { projectId, message }),
  );
}

/** POST /contact-requests/${id}/student-response */
export function respondContactRequest(id: T.ID, accept: boolean): Promise<T.ContactRequestView> {
  return call(
    () => opportunities.respondContactRequest(id, accept),
    () => req<T.ContactRequestView>('POST', `/contact-requests/${id}/student-response`, { accept }),
  );
}

/** POST /contact-requests/${id}/decision */
export function decideContactRequest(id: T.ID, approve: boolean): Promise<T.ContactRequestView> {
  return call(
    () => opportunities.decideContactRequest(id, approve),
    () => req<T.ContactRequestView>('POST', `/contact-requests/${id}/decision`, { approve }),
  );
}

/** GET /company/saved-projects */
export function listSavedProjectIds(): Promise<T.ID[]> {
  return call(
    () => opportunities.listSavedProjectIds(),
    () => req<T.ID[]>('GET', `/company/saved-projects`),
  );
}

/** PUT /company/saved-projects/${projectId} */
export function toggleSavedProject(projectId: T.ID): Promise<{ saved: boolean }> {
  return call(
    () => opportunities.toggleSavedProject(projectId),
    () => req<{ saved: boolean }>('PUT', `/company/saved-projects/${projectId}`),
  );
}

/** GET /company/verification */
export function getVerification(): Promise<{ company: T.Company; canShowInterest: boolean }> {
  return call(
    () => platform.getVerification(),
    () => req<{ company: T.Company; canShowInterest: boolean }>('GET', `/company/verification`),
  );
}

/** PUT /company/verification */
export function submitVerification(input: {
  name: string;
  workEmail: string;
  registrationNumber: string;
  website: string;
  jobFairs: string[];
}): Promise<T.Company> {
  return call(
    () => platform.submitVerification(input),
    () => req<T.Company>('PUT', `/company/verification`, input),
  );
}
