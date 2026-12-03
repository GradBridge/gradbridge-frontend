import * as auth from './auth';
import * as projects from './projects';
import * as opp from './opportunities';
import * as events from './events';
import { db } from './db';
import { toPublic } from './ctx';
import { ACCOUNTS, as, expectCode, freshDb } from './testing';

beforeEach(freshDb);

describe('privacy and visibility', () => {
  it('visitors only see published projects with public privacy', () => {
    as(null);
    const { items, total } = projects.listProjects({ pageSize: 50 });
    expect(items.every((p) => p.status === 'published' && p.privacy === 'public')).toBe(true);
    expect(total).toBe(5);
    expect(items.map((p) => p.id)).not.toContain('p-t04'); // in progress
  });
  it('college_only is hidden from visitors (403) but visible to students', () => {
    as(null);
    expectCode(() => projects.getPublicProject('p-7'), 'FORBIDDEN');
    as(ACCOUNTS.yara);
    expect(projects.getPublicProject('p-7').name).toBe('StudyBuddy Planner');
  });
  it('companies_after_approval is visible to verified companies only', () => {
    as(ACCOUNTS.nile);
    expect(projects.getPublicProject('p-6').id).toBe('p-6');
    as(ACCOUNTS.newco);
    expectCode(() => projects.getPublicProject('p-6'), 'FORBIDDEN');
    as(null);
    expectCode(() => projects.getPublicProject('p-6'), 'FORBIDDEN');
  });
  it('private projects are never listed or readable by the public', () => {
    as(ACCOUNTS.nile);
    expectCode(() => projects.getPublicProject('p-8'), 'FORBIDDEN');
    expect(projects.listProjects({ pageSize: 50 }).items.map((p) => p.id)).not.toContain('p-8');
  });
  it('search combines with the field filter', () => {
    as(null);
    expect(projects.listProjects({ q: 'clinic' }).items.map((p) => p.id)).toEqual(['p-1']);
    expect(projects.listProjects({ q: 'clinic', field: 'IoT' }).total).toBe(0);
    expect(projects.listProjects({ field: 'IoT' }).items.every((p) => p.field === 'IoT')).toBe(
      true,
    );
  });
  it('public data never contains a student e-mail address', () => {
    as(null);
    const json = JSON.stringify(projects.listProjects({ pageSize: 50 }));
    expect(json).not.toMatch(/@fci\.kfs\.edu\.eg/);
    const all = db().projects.map((p) => JSON.stringify(toPublic(p)));
    expect(all.join('')).not.toMatch(/@fci\.kfs\.edu\.eg/);
    expect(JSON.stringify(projects.getPublicProject('p-1'))).not.toMatch(/email|phone/i);
  });
  it('hidden evidence links are not returned to the public', () => {
    as(null);
    expect(projects.getPublicProject('p-1').evidence.every((e) => e.allowed)).toBe(true);
  });
});

describe('company interest', () => {
  it('verified companies can show interest once; unverified cannot', () => {
    as(ACCOUNTS.nile);
    const r = opp.createContactRequest('p-3', 'We would like to talk.');
    expect(r.status).toBe('pending');
    expectCode(() => opp.createContactRequest('p-3', 'again'), 'ALREADY_REQUESTED');
    as(ACCOUNTS.newco);
    expectCode(() => opp.createContactRequest('p-3', 'hello'), 'FORBIDDEN');
  });
  it('the college relays: student accepts, then admin approves', () => {
    const leader = db().memberships.find((m) => m.teamId === 'team-g1' && m.isLeader)!;
    as(db().users.find((u) => u.id === leader.studentId)!.email);
    expect(opp.respondContactRequest(db().contactRequests[0].id, true).status).toBe(
      'student_accepted',
    );
    as(ACCOUNTS.nile);
    expectCode(() => opp.decideContactRequest(db().contactRequests[0].id, true), 'FORBIDDEN');
    as(ACCOUNTS.admin);
    expect(opp.decideContactRequest(db().contactRequests[0].id, true).status).toBe('approved');
  });
  it('companies never receive student contact data in their request views', () => {
    as(ACCOUNTS.nile);
    expect(JSON.stringify(opp.listContactRequests())).not.toMatch(/@fci\.kfs\.edu\.eg/);
  });
  it('closed and pending challenges are not public', () => {
    as(null);
    const ids = opp.listPublicChallenges().map((c) => c.id);
    expect(ids).toEqual(['ch-1']);
    expectCode(() => opp.getPublicChallenge('ch-2'), 'NOT_FOUND');
    expectCode(() => opp.getPublicChallenge('ch-3'), 'NOT_FOUND');
  });
  it('QR preview exposes limited info only', () => {
    as(ACCOUNTS.nile);
    const q = events.getQrPreview('qr-careconnect');
    expect(Object.keys(q).sort()).toEqual([
      'doctorName',
      'eventTitle',
      'problem',
      'projectId',
      'sessionActive',
      'teamName',
      'title',
      'token',
    ]);
  });
});

describe('authentication', () => {
  it('accepts OTP 123456, counts wrong attempts and locks after five', () => {
    auth.requestOtp(ACCOUNTS.nour);
    try {
      auth.verifyOtp(ACCOUNTS.nour, '000000');
    } catch (e) {
      expect((e as { details?: { attemptsLeft: number } }).details?.attemptsLeft).toBe(4);
    }
    for (let i = 0; i < 3; i++)
      expectCode(() => auth.verifyOtp(ACCOUNTS.nour, '111111'), 'OTP_INVALID');
    expectCode(() => auth.verifyOtp(ACCOUNTS.nour, '222222'), 'OTP_LOCKED');
    expectCode(() => auth.verifyOtp(ACCOUNTS.nour, '123456'), 'OTP_LOCKED');
  });
  it('role comes from the account', () => {
    expect(auth.verifyOtp(ACCOUNTS.dalia, '123456').role).toBe('doctor');
    expect(auth.verifyOtp(ACCOUNTS.newco, '123456')).toMatchObject({
      role: 'company',
      companyStatus: 'unverified',
    });
  });
  it('unknown e-mail cannot log in; student register needs a college e-mail; company starts unverified', () => {
    expectCode(() => auth.requestOtp('nobody@example.com'), 'NOT_FOUND');
    expectCode(
      () => auth.register({ role: 'student', name: 'A B', email: 'ab@gmail.com' }),
      'VALIDATION',
    );
    expectCode(
      () => auth.register({ role: 'student', name: 'Nour', email: ACCOUNTS.nour }),
      'CONFLICT',
    );
    auth.register({ role: 'student', name: 'Sara Adel', email: 'sara.adel@fci.kfs.edu.eg' });
    expect(auth.verifyOtp('sara.adel@fci.kfs.edu.eg', '123456').role).toBe('student');
    auth.register({
      role: 'company',
      name: 'Mo',
      email: 'mo@acme.example',
      companyName: 'Acme',
      workEmail: 'mo@acme.example',
      registrationNumber: 'CR-1',
      website: 'https://acme.example',
    });
    expect(auth.verifyOtp('mo@acme.example', '123456')).toMatchObject({
      role: 'company',
      companyStatus: 'unverified',
    });
  });
});
