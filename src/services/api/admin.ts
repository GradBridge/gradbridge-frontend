// Generated once from the API table in README.md; edit freely, keep README.md in sync.
import type * as T from '@/types';
import { call, req } from './client';
import * as platform from '../mock/platform';

/** GET /admin/users */
export function listUsers(
  q: { role?: string; status?: string; q?: string } = {},
): Promise<T.UserRow[]> {
  return call(
    () => platform.listUsers(q),
    () => req<T.UserRow[]>('GET', `/admin/users`, q),
  );
}

/** PATCH /admin/users/${id}/status */
export function setUserStatus(id: T.ID, status: 'active' | 'suspended'): Promise<T.UserRow> {
  return call(
    () => platform.setUserStatus(id, status),
    () => req<T.UserRow>('PATCH', `/admin/users/${id}/status`, { status }),
  );
}

/** POST /admin/doctors */
export function inviteDoctor(input: {
  name: string;
  email: string;
  department: T.Department;
}): Promise<T.UserRow> {
  return call(
    () => platform.inviteDoctor(input),
    () => req<T.UserRow>('POST', `/admin/doctors`, input),
  );
}

/** GET /admin/companies */
export function listCompanies(status?: T.CompanyStatus): Promise<T.CompanyRow[]> {
  return call(
    () => platform.listCompanies(status),
    () => req<T.CompanyRow[]>('GET', `/admin/companies`, { status }),
  );
}

/** POST /admin/companies/${id}/decision */
export function decideCompany(id: T.ID, verify: boolean, reason?: string): Promise<T.CompanyRow> {
  return call(
    () => platform.decideCompany(id, verify, reason),
    () => req<T.CompanyRow>('POST', `/admin/companies/${id}/decision`, { verify, reason }),
  );
}

/** GET /admin/projects */
export function listAllProjects(): Promise<T.AdminProjectRow[]> {
  return call(
    () => platform.listAllProjects(),
    () => req<T.AdminProjectRow[]>('GET', `/admin/projects`),
  );
}

/** POST /admin/projects/${id}/withdraw */
export function adminWithdrawProject(id: T.ID): Promise<T.Project> {
  return call(
    () => platform.adminWithdrawProject(id),
    () => req<T.Project>('POST', `/admin/projects/${id}/withdraw`),
  );
}

/** GET /admin/audit */
export function listAudit(): Promise<T.AuditEntry[]> {
  return call(
    () => platform.listAudit(),
    () => req<T.AuditEntry[]>('GET', `/admin/audit`),
  );
}

/** GET /stats */
export function getStats(): Promise<T.StatsSummary> {
  return call(
    () => platform.getStats(),
    () => req<T.StatsSummary>('GET', `/stats`),
  );
}
