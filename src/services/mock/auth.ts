import { AppError } from '@/types';
import type { SessionUser, Student, Department } from '@/types';
import { COLLEGE_DOMAIN, DEMO_OTP } from '@/utils/constants';
import { db, nowIso, setMockSession, uid } from './db';
import { invalid, notify, sessionUserOf, adminIds } from './ctx';

const MAX_ATTEMPTS = 5;
const norm = (e: string) => e.trim().toLowerCase();

export function requestOtp(email: string): {
  sentTo: string;
  expiresInSeconds: number;
  resendAfterSeconds: number;
} {
  const e = norm(email);
  const user = db().users.find((u) => u.email.toLowerCase() === e);
  if (!user)
    throw new AppError(
      'NOT_FOUND',
      'We could not find an account with this email. Register first.',
      404,
    );
  if (user.status === 'suspended')
    throw new AppError('FORBIDDEN', 'This account is suspended. Contact the college.', 403);
  const rec = db().otp[e];
  if (rec?.lockedUntil && rec.lockedUntil > Date.now())
    throw new AppError('OTP_LOCKED', 'Too many wrong codes. Try again in a few minutes.', 429);
  db().otp[e] = { attempts: 0 };
  return { sentTo: e, expiresInSeconds: 600, resendAfterSeconds: 30 };
}

export function verifyOtp(email: string, code: string): SessionUser {
  const e = norm(email);
  const d = db();
  const user = d.users.find((u) => u.email.toLowerCase() === e);
  if (!user) throw new AppError('NOT_FOUND', 'We could not find an account with this email.', 404);
  const rec = (d.otp[e] ??= { attempts: 0 });
  if (rec.lockedUntil && rec.lockedUntil > Date.now())
    throw new AppError('OTP_LOCKED', 'Too many wrong codes. Try again in a few minutes.', 429);
  if (code.trim() !== DEMO_OTP) {
    rec.attempts += 1;
    const left = MAX_ATTEMPTS - rec.attempts;
    if (left <= 0) {
      rec.lockedUntil = Date.now() + 5 * 60000;
      throw new AppError('OTP_LOCKED', 'Too many wrong codes. Try again in 5 minutes.', 429, {
        attemptsLeft: 0,
      });
    }
    throw new AppError(
      'OTP_INVALID',
      `That code is not right. ${left} ${left === 1 ? 'attempt' : 'attempts'} left.`,
      401,
      { attemptsLeft: left },
    );
  }
  rec.attempts = 0;
  if (user.status === 'suspended')
    throw new AppError('FORBIDDEN', 'This account is suspended. Contact the college.', 403);
  setMockSession(user.id);
  return sessionUserOf(user);
}

export interface RegisterInput {
  role: 'student' | 'company';
  name: string;
  email: string;
  department?: Department;
  companyName?: string;
  workEmail?: string;
  registrationNumber?: string;
  website?: string;
}

/** The role comes from this call's `role` only for self-registration of students and companies. Doctors/admins are invited. */
export function register(input: RegisterInput): { email: string } {
  const d = db();
  const email = norm(input.email);
  if (!input.name.trim()) invalid('Enter your full name.', { field: 'name' });
  if (d.users.some((u) => u.email.toLowerCase() === email))
    throw new AppError(
      'CONFLICT',
      'An account with this email already exists. Log in instead.',
      409,
      { field: 'email' },
    );
  if (input.role === 'student') {
    if (!email.endsWith(COLLEGE_DOMAIN))
      invalid(`Use your college email (ends with ${COLLEGE_DOMAIN}).`, { field: 'email' });
    const id = uid('u');
    d.users.push({
      id,
      name: input.name.trim(),
      email,
      role: 'student',
      status: 'active',
      createdAt: nowIso(),
    });
    d.students.push({
      id,
      department: (input.department ?? 'Computer Science') as Student['department'],
    });
  } else if (input.role === 'company') {
    const missing = (['companyName', 'workEmail', 'registrationNumber', 'website'] as const).find(
      (k) => !input[k]?.trim(),
    );
    if (missing) invalid('Fill in all company details.', { field: missing });
    const id = uid('u');
    const cid = uid('c');
    d.companies.push({
      id: cid,
      name: input.companyName!.trim(),
      domain: email.split('@')[1] ?? '',
      workEmail: input.workEmail!.trim(),
      registrationNumber: input.registrationNumber!.trim(),
      website: input.website!.trim(),
      status: 'unverified',
      jobFairs: [],
      about: '',
    });
    d.users.push({
      id,
      name: input.name.trim(),
      email,
      role: 'company',
      status: 'active',
      createdAt: nowIso(),
    });
    d.companyUsers.push({ id, companyId: cid });
    notify(adminIds(), {
      type: 'request',
      title: 'New company is waiting for verification',
      body: input.companyName!.trim(),
      link: '/admin/companies',
    });
  } else {
    invalid('Choose Student or Company.');
  }
  return { email };
}

export function logout() {
  setMockSession(null);
}
