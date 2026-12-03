import {
  Bell,
  Briefcase,
  Building2,
  CalendarDays,
  ClipboardList,
  FileText,
  FolderKanban,
  Info,
  LayoutDashboard,
  LifeBuoy,
  ListChecks,
  LogOut,
  MessageSquare,
  MessagesSquare,
  ScrollText,
  Search,
  Settings,
  ShieldCheck,
  Trophy,
  User,
  UserCheck,
  Users,
  type LucideIcon,
  TrendingUp,
  Inbox,
  FolderOpen,
  UsersRound,
} from 'lucide-react';
import type { Role } from '@/types';
import { paths } from '@/routes/paths';

export interface NavItem {
  id: string;
  label: string;
  icon: LucideIcon;
  /** Route (may carry a #hash). Omit for actions. */
  to?: string;
  /** Path prefix that also counts as "current" (e.g. all progress tabs). */
  match?: string;
  /** Match the path exactly. */
  end?: boolean;
  badge?: 'notifications' | 'chat';
  action?: 'logout';
}
export interface NavGroup {
  id: string;
  /** Heading of the group (omit for top-level items). */
  label?: string;
  items: NavItem[];
}
export interface SidebarConfig {
  main: NavGroup[];
  footer: NavItem[];
}

const top = (
  id: string,
  label: string,
  icon: LucideIcon,
  to: string,
  extra: Partial<NavItem> = {},
): NavItem => ({ id, label, icon, to, ...extra });

const help = top('help', 'Help', LifeBuoy, paths.contact);
const logout: NavItem = { id: 'logout', label: 'Log out', icon: LogOut, action: 'logout' };
const profile = top('profile', 'Profile', User, `${paths.settings}#profile`);
const settings = top('settings', 'Settings', Settings, paths.settings);
const notifications = top('notifications', 'Notifications', Bell, paths.notifications, {
  badge: 'notifications',
});

/** Section 4.9, labels exactly as in the wireframes. */
export const SIDEBAR: Record<Role, SidebarConfig> = {
  visitor: {
    main: [
      {
        id: 'v',
        items: [
          top('browse', 'Browse projects', Search, paths.home, { end: true, match: '/projects' }),
          top('challenges', 'Challenges', Trophy, paths.challenges, { match: paths.challenges }),
          top('about', 'About', Info, paths.about),
          help,
        ],
      },
    ],
    footer: [],
  },
  student: {
    main: [
      {
        id: 's0',
        items: [top('dashboard', 'Dashboard', LayoutDashboard, paths.student.dashboard)],
      },
      {
        id: 'projects',
        label: 'My Projects',
        items: [
          top('overview', 'Overview', FolderKanban, paths.student.overview),
          top('tasks', 'Tasks', ListChecks, paths.student.tasks),
          top('team', 'Team', Users, paths.student.team),
          top('progress', 'Progress', TrendingUp, paths.student.progress(), {
            match: '/student/progress',
          }),
        ],
      },
      {
        id: 'comm',
        label: 'Communication',
        items: [
          top('chat', 'Chat', MessageSquare, paths.student.chat, { badge: 'chat' }),
          top('qa', 'Q&A', MessagesSquare, paths.student.qa),
        ],
      },
      {
        id: 's1',
        items: [
          top('reports', 'Reports', FileText, paths.student.weeklyReport, {
            match: '/student/reports',
          }),
          top('opportunities', 'Opportunities', Briefcase, paths.student.interest, {
            match: '/student/opportunities',
          }),
          notifications,
        ],
      },
    ],
    footer: [profile, settings, help, logout],
  },
  doctor: {
    main: [
      {
        id: 'd',
        items: [
          top('dashboard', 'Dashboard', LayoutDashboard, paths.doctor.dashboard),
          top('assigned', 'Assigned Projects', FolderOpen, paths.doctor.projects, {
            match: paths.doctor.projects,
          }),
          top('teams', 'Students / Teams', UsersRound, paths.doctor.meetings),
          top('reviews', 'Reviews', ClipboardList, paths.doctor.reviews),
          top('reports', 'Reports', FileText, paths.doctor.reports),
          notifications,
        ],
      },
    ],
    footer: [profile, settings, help, logout],
  },
  company: {
    main: [
      {
        id: 'c',
        items: [
          top('dashboard', 'Dashboard', LayoutDashboard, paths.company.dashboard),
          top('projects', 'Projects', FolderOpen, paths.company.projects),
          top('challenges', 'Challenges', Trophy, paths.company.challenges),
          top('requests', 'Applications / Requests', Inbox, paths.company.requests),
          top('jobfairs', 'Job Fairs', CalendarDays, paths.company.jobFairs, {
            match: '/company/job-fairs',
          }),
          notifications,
        ],
      },
    ],
    footer: [profile, settings, help, logout],
  },
  admin: {
    main: [
      {
        id: 'a',
        items: [
          top('dashboard', 'Dashboard', LayoutDashboard, paths.admin.dashboard),
          top('users', 'Users', Users, paths.admin.users),
          top('companies', 'Companies', Building2, paths.admin.companies),
          top('projects', 'Projects', FolderOpen, paths.admin.projects),
          top('requests', 'Requests', Inbox, paths.admin.requests),
          top('events', 'Events', CalendarDays, paths.admin.events),
          top('doctors', 'Doctors', UserCheck, paths.admin.doctors),
          top('reports', 'Reports', ScrollText, paths.admin.reports),
          top('audit', 'Audit / Activity', ShieldCheck, paths.admin.audit),
        ],
      },
    ],
    footer: [settings, help, logout],
  },
};

/** Whether `item` is the current page. Items sharing a path are told apart by their #hash. */
export function isItemActive(
  item: NavItem,
  siblings: NavItem[],
  pathname: string,
  hash: string,
): boolean {
  if (!item.to) return false;
  const [path, itemHash] = item.to.split('#');
  const prefix = item.match ?? path;
  const pathOk = item.end
    ? pathname === path
    : pathname === path || pathname.startsWith(`${prefix}/`) || pathname === prefix;
  if (!pathOk) return false;
  if (itemHash) return hash === `#${itemHash}`;
  // an un-hashed item yields to a hashed sibling on the same path when that hash is showing
  const hashedSibling = siblings.some(
    (s) => s !== item && s.to?.startsWith(`${path}#`) && hash === `#${s.to.split('#')[1]}`,
  );
  return !hashedSibling;
}
