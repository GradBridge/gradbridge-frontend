import type { ID, Page, Project, PublicProject, ProjectQuery, WizardDraft } from '@/types';
import { db } from './db';
import { canViewProject, forbidden, notFound, projectById, toPublic } from './ctx';

/** Published projects the current viewer may see, filtered, searched and paged. */
export function listProjects(q: ProjectQuery = {}): Page<PublicProject> {
  const text = q.q?.trim().toLowerCase();
  const all = db()
    .projects.filter((p) => p.status === 'published' && canViewProject(p))
    .filter((p) => (q.field ? p.field === q.field : true))
    .filter((p) => (q.readiness ? p.readiness === q.readiness : true))
    .filter((p) =>
      text
        ? [p.name, p.problem, p.solution, p.description ?? '', ...p.technologies]
            .join(' ')
            .toLowerCase()
            .includes(text)
        : true,
    )
    .sort((a, b) => (b.publishedAt ?? '').localeCompare(a.publishedAt ?? ''));
  const pageSize = q.pageSize ?? 6;
  const page = Math.max(1, q.page ?? 1);
  return {
    items: all.slice((page - 1) * pageSize, page * pageSize).map(toPublic),
    total: all.length,
    page,
    pageSize,
  };
}

export function getPublicProject(id: ID): PublicProject {
  const p = db().projects.find((x) => x.id === id);
  if (!p) notFound('Project');
  if (!canViewProject(p)) forbidden('This project is not available to your account.');
  return toPublic(p);
}

/** Full record for the team, supervisor and admin (not for the public). */
export function getProject(id: ID): Project {
  const p = projectById(id);
  if (!canViewProject(p)) forbidden();
  return p;
}

export function getDraft(projectId: ID): WizardDraft | null {
  return db().drafts.find((d) => d.projectId === projectId) ?? null;
}
