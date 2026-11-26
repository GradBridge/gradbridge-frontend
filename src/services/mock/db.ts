import type {
  Answer,
  AppEvent,
  AuditEntry,
  Challenge,
  ChatMessage,
  Company,
  ContactRequest,
  DefenseResult,
  ID,
  Meeting,
  Membership,
  Notification,
  Preferences,
  Project,
  Proposal,
  Question,
  Student,
  SupervisionRequest,
  Task,
  Team,
  User,
  WeeklyReport,
  WizardDraft,
} from '@/types';

export interface Db {
  users: User[];
  students: Array<Pick<Student, 'id' | 'department'>>;
  doctors: Array<{ id: ID; department: Student['department'] }>;
  companyUsers: Array<{ id: ID; companyId: ID }>;
  companies: Company[];
  projects: Project[];
  teams: Team[];
  memberships: Membership[];
  supervision: SupervisionRequest[];
  tasks: Task[];
  reports: WeeklyReport[];
  meetings: Meeting[];
  defenses: DefenseResult[];
  chat: ChatMessage[];
  questions: Question[];
  contactRequests: ContactRequest[];
  savedProjects: Array<{ companyId: ID; projectId: ID }>;
  challenges: Challenge[];
  proposals: Proposal[];
  events: AppEvent[];
  notifications: Notification[];
  audit: AuditEntry[];
  drafts: WizardDraft[];
  preferences: Record<ID, Preferences>;
  otp: Record<string, { attempts: number; lockedUntil?: number }>;
  /** teamId -> weeks of the job fair that a student marked "interested" etc. is not needed yet */
  counter: number;
}

export const DEFAULT_PREFS: Preferences = {
  textSize: 'normal',
  highContrast: false,
  notifyEmail: true,
  notifyDigest: false,
  notifyDefense: true,
};

let _db: Db | null = null;
let _session: ID | null = null;
let _seeder: (() => Db) | null = null;

export function registerSeeder(fn: () => Db) {
  _seeder = fn;
}
export function db(): Db {
  if (!_db) {
    if (!_seeder) throw new Error('mock db seeder not registered');
    _db = _seeder();
  }
  return _db;
}
export function resetDb() {
  _db = null;
  _session = null;
}

/** The "logged-in user" for mock calls. The real API reads the access token instead. */
export function setMockSession(userId: ID | null) {
  _session = userId;
}
export function getMockSession(): ID | null {
  return _session;
}

export function uid(prefix: string): ID {
  const d = db();
  d.counter += 1;
  return `${prefix}-${d.counter}`;
}
export const nowIso = () => new Date().toISOString();
export const daysFrom = (n: number, base = new Date()) =>
  new Date(base.getTime() + n * 86400000).toISOString();

export type { Answer };
