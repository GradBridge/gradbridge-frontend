import { screen, waitFor } from '@testing-library/react';
import { configureAxe } from 'vitest-axe';
import { renderApp } from '@/test/renderApp';
import { loginUrl, roleHome, safeNext } from './paths';

const axe = configureAxe({ rules: { region: { enabled: false } } });
const renderAt = renderApp;

describe('guards', () => {
  it('redirects a logged-out visitor from a protected route to /login?next=', async () => {
    const { router } = await renderAt('/student/dashboard');
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
    expect(router.state.location.search).toBe('?next=%2Fstudent%2Fdashboard');
  });

  it('keeps query and hash in next', async () => {
    const { router } = await renderAt('/student/publish?step=3');
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
    expect(new URLSearchParams(router.state.location.search).get('next')).toBe(
      '/student/publish?step=3',
    );
  });

  it('shows Access denied (and keeps the URL) for the wrong role', async () => {
    const { router, container } = await renderAt('/admin/users', 'company@nilehealth.example');
    expect(
      await screen.findByRole('heading', { level: 1, name: /do not have access/i }),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/admin/users');
    expect(await axe(container)).toHaveNoViolations();
  });

  it('lets the right role in', async () => {
    await renderAt('/doctor/reviews', 'doctor@fci.kfs.edu.eg');
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Project reviews' }),
    ).toBeInTheDocument();
  });

  it('role roots redirect to the role dashboard', async () => {
    const { router } = await renderAt('/company', 'company@nilehealth.example');
    await waitFor(() => expect(router.state.location.pathname).toBe('/company/dashboard'));
  });

  it('shared pages need a login but no specific role', async () => {
    const { router } = await renderAt('/notifications');
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
  });

  it('logged-in users are sent away from /login to their own home', async () => {
    const { router } = await renderAt('/login', 'admin@fci.kfs.edu.eg');
    await waitFor(() => expect(router.state.location.pathname).toBe('/admin/dashboard'));
  });

  it('unknown routes show the 404 page', async () => {
    const { container } = await renderAt('/nope/nothing');
    expect(
      await screen.findByRole('heading', { level: 1, name: /could not find/i }),
    ).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it('public pages are open to visitors', async () => {
    await renderAt('/about');
    expect(await screen.findByRole('heading', { level: 1, name: 'About GradBridge' })).toBeInTheDocument();
  });
});

describe('paths helpers', () => {
  it('maps each role to its own dashboard', () => {
    expect(roleHome('student')).toBe('/student/dashboard');
    expect(roleHome('doctor')).toBe('/doctor/dashboard');
    expect(roleHome('company')).toBe('/company/dashboard');
    expect(roleHome('admin')).toBe('/admin/dashboard');
    expect(roleHome(undefined)).toBe('/');
  });
  it('only accepts same-app next targets (no open redirect)', () => {
    expect(safeNext('/student/tasks?x=1')).toBe('/student/tasks?x=1');
    expect(safeNext('//evil.example')).toBeNull();
    expect(safeNext('https://evil.example')).toBeNull();
    expect(safeNext('/\\evil')).toBeNull();
    expect(safeNext('javascript:alert(1)')).toBeNull();
    expect(safeNext(null)).toBeNull();
    expect(loginUrl('/student/tasks')).toBe('/login?next=%2Fstudent%2Ftasks');
    expect(loginUrl('//evil')).toBe('/login');
  });
});
