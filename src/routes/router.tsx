import type { ComponentType } from 'react';
import {
  createBrowserRouter,
  createMemoryRouter,
  Navigate,
  type RouteObject,
} from 'react-router-dom';
import { AppShell, AuthLayout } from '@/layouts';
import { RedirectIfAuthenticated, RequireAuth, RequireRole } from './guards';
import { ComingSoon } from './pages/ComingSoon';
import { NotFound } from './pages/NotFound';
import { RouteError } from './pages/RouteError';
import { RootLayout } from './RootLayout';
import { paths, roleHome } from './paths';

/**
 * Route table. Every screen starts as <ComingSoon/>. When a task is DONE, add `page: () => import('@/features/...')`
 * to its entry (the feature folder's index.ts must `export { default }` of the page component).
 * `handle.title` feeds the breadcrumb and document title.
 */
interface Def {
  path: string;
  title: string;
  /** Lazy page module; defaults to the ComingSoon placeholder. */
  page?: () => Promise<{ default: ComponentType }>;
}

function toRoute({ path, title, page }: Def): RouteObject {
  const handle = { title };
  if (page) return { path, handle, lazy: async () => ({ Component: (await page()).default }) };
  return { path, handle, element: <ComingSoon title={title} /> };
}

/** Pages open to everyone (a logged-in user sees them inside their own shell). */
export const publicDefs: Def[] = [
  { path: '/', title: 'Browse projects', page: () => import('@/features/public/Home') },
  {
    path: '/projects/:id',
    title: 'Project details',
    page: () => import('@/features/public/ProjectDetails'),
  },
  { path: '/challenges', title: 'Challenges', page: () => import('@/features/public/Challenges') },
  {
    path: '/challenges/:id',
    title: 'Challenge',
    page: () => import('@/features/public/Challenges'),
  },
  { path: '/about', title: 'About', page: () => import('@/features/public/About') },
];
export const authDefs: Def[] = [
  { path: '/login', title: 'Log in', page: () => import('@/features/auth/Login') },
  { path: '/register', title: 'Create account', page: () => import('@/features/auth/Register') },
];
export const sharedDefs: Def[] = [
  {
    path: '/notifications',
    title: 'Notifications',
    page: () => import('@/features/shared/Notifications'),
  },
  {
    path: '/settings',
    title: 'Profile & settings',
    page: () => import('@/features/shared/Settings'),
  },
];
export const studentDefs: Def[] = [
  { path: 'dashboard', title: 'Dashboard', page: () => import('@/features/student/Dashboard') },
  {
    path: 'projects/create',
    title: 'Create a project',
    page: () => import('@/features/student/Projects'),
  },
  {
    path: 'projects/join',
    title: 'Join a team',
    page: () => import('@/features/student/Projects/JoinTeam'),
  },
  {
    path: 'overview',
    title: 'Project overview',
    page: () => import('@/features/student/Progress/WorkspaceOverview'),
  },
  { path: 'tasks', title: 'Tasks', page: () => import('@/features/student/Tasks') },
  { path: 'team', title: 'Team', page: () => import('@/features/student/Team') },
  { path: 'progress', title: 'Progress', page: () => import('@/features/student/Progress') },
  { path: 'progress/:tab', title: 'Progress', page: () => import('@/features/student/Progress') },
  { path: 'chat', title: 'Chat', page: () => import('@/features/student/Communication') },
  {
    path: 'qa',
    title: 'Q&A',
    page: () => import('@/features/student/Communication').then((m) => ({ default: m.QA })),
  },
  {
    path: 'reports/weekly',
    title: 'Weekly report',
    page: () => import('@/features/student/WeeklyReports'),
  },
  {
    path: 'reports/final',
    title: 'Final submission',
    page: () => import('@/features/student/FinalSubmission'),
  },
  {
    path: 'publish',
    title: 'Publish your project',
    page: () => import('@/features/student/UploadWizard'),
  },
  {
    path: 'privacy',
    title: 'Privacy settings',
    page: () => import('@/features/student/Privacy'),
  },
  {
    path: 'opportunities/interest',
    title: 'Company interest',
    page: () => import('@/features/student/Opportunities'),
  },
  {
    path: 'opportunities/challenges',
    title: 'Challenges',
    page: () => import('@/features/student/Opportunities').then((m) => ({ default: m.Challenges })),
  },
];
export const doctorDefs: Def[] = [
  { path: 'dashboard', title: 'Dashboard', page: () => import('@/features/doctor/Dashboard') },
  {
    path: 'requests',
    title: 'Supervision requests',
    page: () => import('@/features/doctor/SupervisionRequests'),
  },
  {
    path: 'projects',
    title: 'Assigned projects',
    page: () => import('@/features/doctor/ProgressTracking'),
  },
  {
    path: 'projects/:teamId',
    title: 'Team',
    page: () => import('@/features/doctor/ProgressTracking/TeamDetail'),
  },
  {
    path: 'reports',
    title: 'Weekly reports',
    page: () => import('@/features/doctor/ProgressTracking/ReportsInbox'),
  },
  { path: 'meetings', title: 'Meetings', page: () => import('@/features/doctor/Meetings') },
  {
    path: 'reviews',
    title: 'Project reviews',
    page: () => import('@/features/doctor/ProjectReviews'),
  },
  {
    path: 'defense',
    title: 'Defense results',
    page: () => import('@/features/doctor/DefenseResults'),
  },
];
export const companyDefs: Def[] = [
  { path: 'dashboard', title: 'Dashboard', page: () => import('@/features/company/Dashboard') },
  { path: 'projects', title: 'Projects', page: () => import('@/features/company/SavedProjects') },
  {
    path: 'requests',
    title: 'Requests',
    page: () => import('@/features/company/ContactRequests'),
  },
  { path: 'challenges', title: 'Challenges', page: () => import('@/features/company/Challenges') },
  {
    path: 'verification',
    title: 'Verification',
    page: () => import('@/features/company/Verification'),
  },
  { path: 'job-fairs', title: 'Job fairs', page: () => import('@/features/company/JobFairs') },
  {
    path: 'preview/:token',
    title: 'Project preview',
    page: () => import('@/features/company/JobFairs/QrPreview'),
  },
];
export const adminDefs: Def[] = [
  { path: 'dashboard', title: 'Dashboard', page: () => import('@/features/admin/Dashboard') },
  { path: 'users', title: 'Users', page: () => import('@/features/admin/Users') },
  {
    path: 'companies',
    title: 'Companies',
    page: () => import('@/features/admin/CompanyVerification'),
  },
  {
    path: 'doctors',
    title: 'Doctors',
    page: () => import('@/features/admin/DoctorAccounts'),
  },
  { path: 'projects', title: 'Projects', page: () => import('@/features/admin/Projects') },
  { path: 'requests', title: 'Requests', page: () => import('@/features/admin/ContactRequests') },
  { path: 'events', title: 'Events', page: () => import('@/features/admin/Events') },
  { path: 'reports', title: 'Reports', page: () => import('@/features/admin/Reports') },
  {
    path: 'audit',
    title: 'Audit',
    page: () => import('@/features/admin/DoctorAccounts/AuditLog'),
  },
];

const roleBranch = (
  prefix: string,
  role: 'student' | 'doctor' | 'company' | 'admin',
  defs: Def[],
): RouteObject => ({
  path: prefix,
  element: <RequireRole roles={[role]} />,
  children: [
    { index: true, element: <Navigate to={roleHome(role)} replace /> },
    ...defs.map(toRoute),
  ],
});

export const routes: RouteObject[] = [
  {
    element: <RootLayout />,
    errorElement: <RouteError />,
    children: [
      {
        element: <AuthLayout />,
        children: [
          { element: <RedirectIfAuthenticated to={roleHome} />, children: authDefs.map(toRoute) },
        ],
      },
      {
        element: <AppShell />,
        children: [
          ...publicDefs.map(toRoute),
          { element: <RequireAuth />, children: sharedDefs.map(toRoute) },
          roleBranch('/student', 'student', studentDefs),
          roleBranch('/doctor', 'doctor', doctorDefs),
          roleBranch('/company', 'company', companyDefs),
          roleBranch('/admin', 'admin', adminDefs),
          ...(import.meta.env.DEV
            ? [
                {
                  path: '/dev/ui',
                  handle: { title: 'UI kit' },
                  lazy: async () => ({ Component: (await import('@/dev/DevUI')).default }),
                } satisfies RouteObject,
              ]
            : []),
          { path: '*', handle: { title: 'Not found' }, element: <NotFound /> },
        ],
      },
    ],
  },
];

/** React Router v7 behaviour, opted into early so upgrading later is a no-op. */
export const routerFuture = {
  v7_relativeSplatPath: true,
  v7_fetcherPersist: true,
  v7_normalizeFormMethod: true,
  v7_partialHydration: true,
  v7_skipActionErrorRevalidation: true,
} as const;
export const providerFuture = { v7_startTransition: true } as const;

export const createAppRouter = () => createBrowserRouter(routes, { future: routerFuture });
export const createTestRouter = (initialEntries: string[]) =>
  createMemoryRouter(routes, { initialEntries, future: routerFuture });
export { paths };
