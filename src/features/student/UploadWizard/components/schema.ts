import { z } from 'zod';
import type { FieldPath } from 'react-hook-form';
import type { EvidenceLink, Field, PrivacyLevel, Project, Readiness, WizardDraft } from '@/types';
import type { WizardInput } from '@/services/api/projects';

export const STEPS = [
  { id: 'info', label: 'Information' },
  { id: 'files', label: 'Files' },
  { id: 'privacy', label: 'Privacy' },
  { id: 'review', label: 'Review' },
] as const;
export type StepNo = 1 | 2 | 3 | 4;

export const splitTech = (s: string) =>
  s
    .split(',')
    .map((x) => x.trim())
    .filter(Boolean);

const filled = (r: { label: string; value: string }) => !!r.label.trim() && !!r.value.trim();

export const schema = z.object({
  problem: z.string().trim().min(20, 'Describe the problem in at least 20 characters.'),
  solution: z.string().trim().min(20, 'Describe the solution in at least 20 characters.'),
  results: z
    .array(z.object({ label: z.string(), value: z.string() }))
    .refine(
      (rs) => rs.some(filled),
      'Add at least one result with a label and a value, for example “Wait time” and “−35%”.',
    ),
  technologies: z
    .string()
    .refine((s) => splitTech(s).length > 0, 'List at least one technology, separated by commas.'),
  field: z.enum(['AI', 'Web', 'Data', 'IoT']),
  readiness: z.enum(['idea', 'prototype', 'ready_to_try']),
  evidence: z.array(
    z.object({
      id: z.string(),
      kind: z.enum(['github', 'report', 'slides']),
      label: z.string(),
      url: z.string(),
      allowed: z.boolean(),
    }),
  ),
  privacy: z.string().refine((v) => v !== '', 'Choose who can see your project.'),
  consent: z.boolean().refine((v) => v, 'Tick the box to confirm that you agree to publish.'),
});
export type Values = z.infer<typeof schema>;

export const STEP_FIELDS: Record<StepNo, FieldPath<Values>[]> = {
  1: ['problem', 'solution', 'results', 'technologies', 'field', 'readiness'],
  2: ['evidence'],
  3: ['privacy'],
  4: ['consent'],
};

/** Draft first (restores the person's work), otherwise what the workspace already knows. */
export function toValues(d: WizardDraft | null, p: Project): Values {
  const src = d ?? {
    problem: p.problem,
    solution: p.solution,
    results: p.results,
    technologies: p.technologies,
    field: p.field,
    readiness: p.readiness,
    evidence: p.evidence,
    privacy: null,
    consent: false,
  };
  return {
    problem: src.problem,
    solution: src.solution,
    results: src.results.length > 0 ? src.results : [{ label: '', value: '' }],
    technologies: src.technologies.join(', '),
    field: src.field,
    readiness: src.readiness,
    evidence: src.evidence,
    privacy: src.privacy ?? '',
    consent: src.consent,
  };
}

export function toDraftPatch(v: Values, step: StepNo) {
  return {
    step,
    problem: v.problem,
    solution: v.solution,
    results: v.results.filter((r) => r.label.trim() || r.value.trim()),
    technologies: splitTech(v.technologies),
    field: v.field as Field,
    readiness: v.readiness as Readiness,
    evidence: v.evidence as EvidenceLink[],
    privacy: (v.privacy || null) as PrivacyLevel | null,
    consent: v.consent,
  };
}

export function toInput(v: Values): WizardInput {
  return {
    problem: v.problem,
    solution: v.solution,
    results: v.results.filter(filled),
    technologies: splitTech(v.technologies),
    field: v.field,
    readiness: v.readiness,
    evidence: v.evidence,
    privacy: v.privacy as PrivacyLevel,
    consent: v.consent,
  };
}

export const stepOfField = (name: string): StepNo => {
  const root = name.split('.')[0];
  for (const n of [1, 2, 3, 4] as StepNo[]) if (STEP_FIELDS[n].some((f) => f === root)) return n;
  return 1;
};

export const PRIVACY_COPY: Record<PrivacyLevel, { title: string; text: string }> = {
  public: {
    title: 'Public',
    text: 'Anyone can find and read it, including visitors who are not logged in.',
  },
  college_only: {
    title: 'College only',
    text: 'Only logged-in students and doctors of the college can see it.',
  },
  companies_after_approval: {
    title: 'Companies after approval',
    text: 'Students, doctors and verified companies can see it. Companies never see your contact details.',
  },
  private: {
    title: 'Private',
    text: 'Only your team, your supervisor and the college can see it. It is not listed.',
  },
};
