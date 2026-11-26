import { db, resetDb, setMockSession } from './db';
import './seed';
import { setLatency } from './latency';
import { AppError } from '@/types';
import type { ErrorCode } from '@/types';

export function freshDb() {
  resetDb();
  setLatency(0);
}
/** Logs in as the account with this e-mail (mock session only). */
export function as(email: string | null) {
  if (!email) return setMockSession(null);
  const u = db().users.find((x) => x.email === email);
  if (!u) throw new Error(`no seed user ${email}`);
  setMockSession(u.id);
}
export const ACCOUNTS = {
  nour: 'student@fci.kfs.edu.eg',
  yara: 'student2@fci.kfs.edu.eg',
  omar: 'omar.salah@fci.kfs.edu.eg',
  dalia: 'doctor@fci.kfs.edu.eg',
  karim: 'karim.mostafa@fci.kfs.edu.eg',
  salma: 'salma.youssef@fci.kfs.edu.eg',
  nile: 'company@nilehealth.example',
  newco: 'newco@example.com',
  admin: 'admin@fci.kfs.edu.eg',
} as const;

/** Expect a synchronous mock call to throw an AppError with this code. */
export function expectCode(fn: () => unknown, code: ErrorCode) {
  try {
    fn();
  } catch (e) {
    expect(e).toBeInstanceOf(AppError);
    expect((e as AppError).code).toBe(code);
    return;
  }
  throw new Error(`expected AppError ${code}, nothing was thrown`);
}
