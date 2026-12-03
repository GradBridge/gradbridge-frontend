import { screen } from '@testing-library/react';
import { DEMO, renderApp } from './renderApp';

/**
 * States audit (task 6.3, error state): every data page, opened while the server fails (`?fail=1`,
 * Math.random pinned), must say so with a "Try again" button instead of a blank or half page.
 * Pages that only show a form or static text are not listed.
 */
const PAGES: Array<[role: string, email: string | undefined, path: string]> = [
  ['visitor', undefined, '/'],
  ['visitor', undefined, '/projects/p-1'],
  ['visitor', undefined, '/challenges'],
  ['student', DEMO.student, '/student/dashboard'],
  ['student', DEMO.student, '/student/overview'],
  ['student', DEMO.student, '/student/tasks'],
  ['student', DEMO.student, '/student/team'],
  ['student', DEMO.student, '/student/progress/overview'],
  ['student', DEMO.student, '/student/chat'],
  ['student', DEMO.student, '/student/qa'],
  ['student', DEMO.student, '/student/reports/weekly'],
  ['student', DEMO.student, '/student/reports/final'],
  ['student', DEMO.student, '/student/publish'],
  ['student', DEMO.student, '/student/privacy'],
  ['student', DEMO.student, '/student/opportunities/interest'],
  ['student', DEMO.student, '/student/opportunities/challenges'],
  ['student', DEMO.student, '/notifications'],
  ['student', DEMO.student, '/settings'],
  ['doctor', DEMO.doctor, '/doctor/dashboard'],
  ['doctor', DEMO.doctor, '/doctor/requests'],
  ['doctor', DEMO.doctor, '/doctor/projects'],
  ['doctor', DEMO.doctor, '/doctor/projects/team-04'],
  ['doctor', DEMO.doctor, '/doctor/reports'],
  ['doctor', DEMO.doctor, '/doctor/meetings'],
  ['doctor', DEMO.doctor, '/doctor/reviews'],
  ['doctor', DEMO.doctor, '/doctor/defense'],
  ['company', DEMO.company, '/company/dashboard'],
  ['company', DEMO.company, '/company/projects'],
  ['company', DEMO.company, '/company/requests'],
  ['company', DEMO.company, '/company/challenges'],
  ['company', DEMO.company, '/company/verification'],
  ['company', DEMO.company, '/company/job-fairs'],
  ['admin', DEMO.admin, '/admin/dashboard'],
  ['admin', DEMO.admin, '/admin/users'],
  ['admin', DEMO.admin, '/admin/companies'],
  ['admin', DEMO.admin, '/admin/doctors'],
  ['admin', DEMO.admin, '/admin/projects'],
  ['admin', DEMO.admin, '/admin/requests'],
  ['admin', DEMO.admin, '/admin/events'],
  ['admin', DEMO.admin, '/admin/reports'],
  ['admin', DEMO.admin, '/admin/audit'],
];

describe('error state on every data page', () => {
  it.each(PAGES)('%s %s', async (_role, email, path) => {
    const rnd = vi.spyOn(Math, 'random');
    try {
      await renderApp(path, email, () => {
        // failures are switched on after the helper has logged in
        window.history.pushState({}, '', '/?fail=1');
        rnd.mockReturnValue(0.01);
      });
      const retry = await screen.findAllByRole(
        'button',
        { name: /Try again|Retry/ },
        { timeout: 8000 },
      );
      expect(retry.length).toBeGreaterThan(0);
    } finally {
      rnd.mockRestore();
      window.history.pushState({}, '', '/');
    }
  });
});
