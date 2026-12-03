// Generated once from the API table in README.md; edit freely, keep README.md in sync.
import type * as T from '@/types';
import { call, req } from './client';
import * as lifecycle from '../mock/lifecycle';
import * as projects from '../mock/projects';
import type { WizardInput, FinalSubmissionInput } from '../mock/lifecycle';
export type { WizardInput, FinalSubmissionInput };

/** GET /projects */
export function listProjects(q: T.ProjectQuery = {}): Promise<T.Page<T.PublicProject>> {
  return call(
    () => projects.listProjects(q),
    () => req<T.Page<T.PublicProject>>('GET', `/projects`, q),
  );
}

/** GET /projects/${id} */
export function getPublicProject(id: T.ID): Promise<T.PublicProject> {
  return call(
    () => projects.getPublicProject(id),
    () => req<T.PublicProject>('GET', `/projects/${id}`),
  );
}

/** GET /projects/${id}/record */
export function getProjectRecord(id: T.ID): Promise<T.Project> {
  return call(
    () => projects.getProject(id),
    () => req<T.Project>('GET', `/projects/${id}/record`),
  );
}

/** GET /projects/${projectId}/wizard-draft */
export function getDraft(projectId: T.ID): Promise<T.WizardDraft | null> {
  return call(
    () => projects.getDraft(projectId),
    () => req<T.WizardDraft | null>('GET', `/projects/${projectId}/wizard-draft`),
  );
}

/** PUT /projects/${projectId}/wizard-draft */
export function saveDraft(
  projectId: T.ID,
  draft: Partial<Omit<T.WizardDraft, 'projectId' | 'savedAt'>>,
): Promise<T.WizardDraft> {
  return call(
    () => lifecycle.saveDraft(projectId, draft),
    () => req<T.WizardDraft>('PUT', `/projects/${projectId}/wizard-draft`, draft),
  );
}

/** POST /projects/${projectId}/publish-request */
export function submitWizard(projectId: T.ID, input: WizardInput): Promise<T.Project> {
  return call(
    () => lifecycle.submitWizard(projectId, input),
    () => req<T.Project>('POST', `/projects/${projectId}/publish-request`, input),
  );
}

/** POST /projects/${projectId}/final-submission */
export function submitFinal(projectId: T.ID, input: FinalSubmissionInput = {}): Promise<T.Project> {
  return call(
    () => lifecycle.submitFinal(projectId, input),
    () => req<T.Project>('POST', `/projects/${projectId}/final-submission`, input),
  );
}

/** GET /projects/${projectId}/defense */
export function getDefenseResult(projectId: T.ID): Promise<T.DefenseResult | null> {
  return call(
    () => lifecycle.getDefenseResult(projectId),
    () => req<T.DefenseResult | null>('GET', `/projects/${projectId}/defense`),
  );
}

/** POST /projects/${projectId}/withdraw */
export function withdrawProject(projectId: T.ID): Promise<T.Project> {
  return call(
    () => lifecycle.withdrawProject(projectId),
    () => req<T.Project>('POST', `/projects/${projectId}/withdraw`),
  );
}

/** PATCH /projects/${projectId}/privacy */
export function setPrivacy(projectId: T.ID, privacy: T.PrivacyLevel): Promise<T.Project> {
  return call(
    () => lifecycle.setPrivacy(projectId, privacy),
    () => req<T.Project>('PATCH', `/projects/${projectId}/privacy`, { privacy }),
  );
}

/** PATCH /projects/${projectId}/evidence/${evidenceId} */
export function setEvidenceVisibility(
  projectId: T.ID,
  evidenceId: T.ID,
  allowed: boolean,
): Promise<T.Project> {
  return call(
    () => lifecycle.setEvidenceVisibility(projectId, evidenceId, allowed),
    () => req<T.Project>('PATCH', `/projects/${projectId}/evidence/${evidenceId}`, { allowed }),
  );
}
