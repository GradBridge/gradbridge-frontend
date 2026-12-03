import { db } from './db';
import * as lifecycle from './lifecycle';
import { ACCOUNTS, as, expectCode, freshDb } from './testing';

beforeEach(freshDb);

const SUBMITTED = 'p-t05'; // submitted, supervised by the demo doctor
const project = () => db().projects.find((p) => p.id === SUBMITTED)!;
const defenseNotes = () =>
  db().notifications.filter((n) => n.title === 'Your defense result is recorded');

describe('recording a defense and the audit log', () => {
  it('an admin recording a defense writes exactly one audit entry with the actor and the project', () => {
    const admin = db().users.find((u) => u.email === ACCOUNTS.admin)!;
    const before = db().audit.length;
    as(ACCOUNTS.admin);
    lifecycle.recordDefense(SUBMITTED, { result: 'passed', notes: 'Recorded by the college.' });

    expect(db().audit).toHaveLength(before + 1);
    expect(db().audit[0]).toMatchObject({
      actorId: admin.id,
      actorName: admin.name,
      action: 'Recorded defense',
      target: project().name,
    });
  });

  it('a doctor recording their own project’s defense writes no audit entry, as before', () => {
    const before = db().audit.length;
    as(ACCOUNTS.dalia);
    lifecycle.recordDefense(SUBMITTED, { result: 'passed', notes: 'Clear demo.' });
    expect(db().audit).toHaveLength(before);
  });

  it('the defense result and the team notification are the same for admin and doctor', () => {
    const run = (who: string) => {
      freshDb();
      as(who);
      const r = lifecycle.recordDefense(SUBMITTED, {
        result: 'passed_with_notes',
        notes: 'Tidy up.',
      });
      return {
        result: r.result,
        notes: r.notes,
        recordedBy: r.recordedById,
        status: project().status,
        notified: defenseNotes().map((n) => [n.userId, n.body, n.link]),
      };
    };
    const byDoctor = run(ACCOUNTS.dalia);
    const byAdmin = run(ACCOUNTS.admin);
    expect(byAdmin.status).toBe('defended');
    expect(byAdmin.result).toBe(byDoctor.result);
    expect(byAdmin.notes).toBe(byDoctor.notes);
    expect(byAdmin.notified.length).toBeGreaterThan(0);
    expect(byAdmin.notified).toEqual(byDoctor.notified);
    // only who recorded it differs
    expect(byAdmin.recordedBy).not.toBe(byDoctor.recordedBy);
  });

  it('a recording that is refused writes no audit entry, and a second one does not duplicate it', () => {
    as(ACCOUNTS.admin);
    const before = db().audit.length;
    const recorded = () => db().audit.filter((a) => a.action === 'Recorded defense').length;
    const seeded = recorded(); // the seed already holds one
    // not submitted yet
    expectCode(
      () => lifecycle.recordDefense('p-t04', { result: 'passed', notes: 'x' }),
      'INVALID_STATE',
    );
    // missing note
    expectCode(
      () => lifecycle.recordDefense(SUBMITTED, { result: 'passed', notes: ' ' }),
      'VALIDATION',
    );
    expect(db().audit).toHaveLength(before);

    lifecycle.recordDefense(SUBMITTED, { result: 'passed', notes: 'Good.' });
    expectCode(
      () => lifecycle.recordDefense(SUBMITTED, { result: 'passed', notes: 'Again.' }),
      'INVALID_STATE',
    );
    expect(recorded()).toBe(seeded + 1);
  });
});
