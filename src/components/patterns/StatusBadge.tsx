import { Badge, type BadgeTone } from '@/components/ui';
import type {
  ChallengeStatus,
  CompanyStatus,
  ContactRequestStatus,
  DefenseResult,
  EventType,
  MembershipState,
  PrivacyLevel,
  ProgressHealth,
  ProjectStatus,
  Readiness,
  ReviewDecision,
  SupervisionRequestStatus,
  TaskStatus,
  User,
} from '@/types';

type Entry = { label: string; tone: BadgeTone };
const e = (label: string, tone: BadgeTone): Entry => ({ label, tone });

/** One text label + tone per domain enum value. Status is never colour alone (Badge adds an icon). */
export const STATUS = {
  project: {
    in_progress: e('In progress', 'info'),
    submitted: e('Submitted', 'info'),
    defended: e('Defended', 'info'),
    pending_approval: e('Pending approval', 'warning'),
    published: e('Published', 'success'),
    rejected: e('Rejected', 'danger'),
    withdrawn: e('Withdrawn', 'neutral'),
  } satisfies Record<ProjectStatus, Entry>,
  privacy: {
    public: e('Public', 'info'),
    college_only: e('College only', 'neutral'),
    companies_after_approval: e('Companies after approval', 'neutral'),
    private: e('Private', 'neutral'),
  } satisfies Record<PrivacyLevel, Entry>,
  readiness: {
    idea: e('Idea', 'neutral'),
    prototype: e('Prototype', 'info'),
    ready_to_try: e('Ready to try', 'success'),
  } satisfies Record<Readiness, Entry>,
  health: {
    on_track: e('On track', 'success'),
    at_risk: e('At risk', 'warning'),
    late: e('Late', 'danger'),
  } satisfies Record<ProgressHealth, Entry>,
  task: {
    todo: e('To do', 'neutral'),
    in_progress: e('In progress', 'info'),
    done: e('Done', 'success'),
    done_late: e('Done late', 'warning'),
  } satisfies Record<TaskStatus | 'done_late', Entry>,
  membership: {
    pending: e('Pending', 'warning'),
    active: e('Active', 'success'),
    rejected: e('Declined', 'danger'),
    removed: e('Removed', 'neutral'),
  } satisfies Record<MembershipState, Entry>,
  company: {
    unverified: e('Unverified', 'warning'),
    verified: e('Verified', 'success'),
    rejected: e('Rejected', 'danger'),
  } satisfies Record<CompanyStatus, Entry>,
  contact: {
    pending: e('Pending', 'warning'),
    student_accepted: e('Team accepted', 'info'),
    student_declined: e('Team declined', 'danger'),
    approved: e('Approved', 'success'),
    declined: e('Declined', 'danger'),
  } satisfies Record<ContactRequestStatus, Entry>,
  challenge: {
    pending_review: e('Pending review', 'warning'),
    published: e('Open', 'success'),
    rejected: e('Rejected', 'danger'),
    closed: e('Closed', 'neutral'),
  } satisfies Record<ChallengeStatus, Entry>,
  supervision: {
    pending: e('Pending', 'warning'),
    accepted: e('Accepted', 'success'),
    declined: e('Declined', 'danger'),
  } satisfies Record<SupervisionRequestStatus, Entry>,
  review: {
    pending: e('Pending', 'warning'),
    approved: e('Approved', 'success'),
    rejected: e('Rejected', 'danger'),
  } satisfies Record<ReviewDecision, Entry>,
  defense: {
    passed: e('Passed', 'success'),
    passed_with_notes: e('Passed with notes', 'warning'),
    failed: e('Failed', 'danger'),
  } satisfies Record<DefenseResult['result'], Entry>,
  user: {
    active: e('Active', 'success'),
    invited: e('Invited', 'info'),
    suspended: e('Suspended', 'danger'),
  } satisfies Record<User['status'], Entry>,
  event: {
    defense: e('Defense', 'info'),
    job_fair: e('Job fair', 'neutral'),
  } satisfies Record<EventType, Entry>,
} as const;

export type StatusKind = keyof typeof STATUS;
export type StatusValue<K extends StatusKind> = keyof (typeof STATUS)[K];

export interface StatusBadgeProps<K extends StatusKind> {
  kind: K;
  value: StatusValue<K>;
  className?: string;
}

export function StatusBadge<K extends StatusKind>({ kind, value, className }: StatusBadgeProps<K>) {
  const entry = (STATUS[kind] as Record<string, Entry>)[value as string];
  if (!entry) return <Badge className={className}>{String(value)}</Badge>;
  return (
    <Badge tone={entry.tone} className={className}>
      {entry.label}
    </Badge>
  );
}

export function statusLabel<K extends StatusKind>(kind: K, value: StatusValue<K>): string {
  return (STATUS[kind] as Record<string, Entry>)[value as string]?.label ?? String(value);
}
