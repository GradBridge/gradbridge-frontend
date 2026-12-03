import type { Role } from '@/types';

/** Every URL in the app. Use these helpers, never string literals, in links and navigation. */
export const paths = {
  home: '/',
  project: (id: string) => `/projects/${id}`,
  challenges: '/challenges',
  challenge: (id: string) => `/challenges/${id}`,
  about: '/about',
  contact: '/about#contact',
  login: '/login',
  register: '/register',
  notifications: '/notifications',
  settings: '/settings',
  student: {
    dashboard: '/student/dashboard',
    createProject: '/student/projects/create',
    joinTeam: '/student/projects/join',
    overview: '/student/overview',
    tasks: '/student/tasks',
    team: '/student/team',
    progress: (tab: 'overview' | 'timeline' | 'participation' = 'overview') =>
      `/student/progress/${tab}`,
    chat: '/student/chat',
    qa: '/student/qa',
    weeklyReport: '/student/reports/weekly',
    finalSubmission: '/student/reports/final',
    publish: (step?: 1 | 2 | 3 | 4) =>
      step ? `/student/publish?step=${step}` : '/student/publish',
    privacy: '/student/privacy',
    interest: '/student/opportunities/interest',
    studentChallenges: '/student/opportunities/challenges',
  },
  doctor: {
    dashboard: '/doctor/dashboard',
    requests: '/doctor/requests',
    projects: '/doctor/projects',
    team: (teamId: string) => `/doctor/projects/${teamId}`,
    reports: '/doctor/reports',
    meetings: '/doctor/meetings',
    reviews: '/doctor/reviews',
    defense: '/doctor/defense',
  },
  company: {
    dashboard: '/company/dashboard',
    projects: '/company/projects',
    requests: '/company/requests',
    challenges: '/company/challenges',
    verification: '/company/verification',
    jobFairs: '/company/job-fairs',
    preview: (token: string) => `/company/preview/${token}`,
  },
  admin: {
    dashboard: '/admin/dashboard',
    users: '/admin/users',
    companies: '/admin/companies',
    doctors: '/admin/doctors',
    projects: '/admin/projects',
    requests: '/admin/requests',
    events: '/admin/events',
    reports: '/admin/reports',
    audit: '/admin/audit',
  },
} as const;

export type AppRole = Exclude<Role, 'visitor'>;

/** Where each role lands after login. */
export function roleHome(role: Role | undefined | null): string {
  switch (role) {
    case 'student':
      return paths.student.dashboard;
    case 'doctor':
      return paths.doctor.dashboard;
    case 'company':
      return paths.company.dashboard;
    case 'admin':
      return paths.admin.dashboard;
    default:
      return paths.home;
  }
}

/** `?next=` may only point inside the app: a single leading slash, no scheme, no `//host`. */
export function safeNext(next: string | null | undefined): string | null {
  if (!next) return null;
  if (!next.startsWith('/') || next.startsWith('//') || next.includes('\\')) return null;
  if (/^\/[a-z][a-z0-9+.-]*:/i.test(next)) return null;
  return next;
}

export function loginUrl(next?: string): string {
  const n = safeNext(next);
  return n && n !== '/' ? `${paths.login}?next=${encodeURIComponent(n)}` : paths.login;
}
