import { db } from './db';
import * as teams from './teams';
import { ACCOUNTS, as, expectCode, freshDb } from './testing';

beforeEach(freshDb);

describe('join-code rules', () => {
  it('rejects an unknown code', () => {
    as(ACCOUNTS.yara);
    expectCode(() => teams.joinTeam('NOPE99'), 'CODE_NOT_FOUND');
    expectCode(() => teams.joinTeam('   '), 'VALIDATION');
  });
  it('rejects an expired code', () => {
    as(ACCOUNTS.yara);
    expectCode(() => teams.joinTeam('TEAM03'), 'CODE_EXPIRED');
  });
  it('rejects a disabled code and accepts it again after renewal', () => {
    as(ACCOUNTS.nour);
    teams.setJoinCodeDisabled('team-04', true);
    as(ACCOUNTS.yara);
    expectCode(() => teams.joinTeam('CARE04'), 'CODE_DISABLED');
    as(ACCOUNTS.nour);
    const fresh = teams.renewJoinCode('team-04');
    as(ACCOUNTS.yara);
    expect(teams.joinTeam(fresh.code).teamName).toBe('Team 04');
  });
  it('rejects a full team', () => {
    db().teams.find((t) => t.id === 'team-04')!.joinCode.maxSize = 4;
    as(ACCOUNTS.yara);
    expectCode(() => teams.joinTeam('CARE04'), 'TEAM_FULL');
  });
  it('rejects a student who already has an active project', () => {
    as(ACCOUNTS.nour);
    expectCode(() => teams.joinTeam('TEAM01'), 'ALREADY_IN_PROJECT');
  });
  it('creates a pending request (case- and space-insensitive), blocks a second one, and the leader accepts', () => {
    as(ACCOUNTS.yara);
    expect(teams.getMyWorkspace().membership).toBe('none');
    teams.joinTeam('  care04 ');
    expect(teams.getMyWorkspace().membership).toBe('pending');
    expectCode(() => teams.joinTeam('TEAM01'), 'ALREADY_REQUESTED');
    as(ACCOUNTS.nour);
    const pending = db().memberships.find(
      (m) => m.studentId === 'u-yara' && m.state === 'pending',
    )!;
    teams.decideJoinRequest(pending.id, true);
    as(ACCOUNTS.yara);
    expect(teams.getMyWorkspace().membership).toBe('active');
  });
  it('a full team cannot accept one more member even if requests were pending', () => {
    as(ACCOUNTS.yara);
    teams.joinTeam('CARE04');
    db().teams.find((t) => t.id === 'team-04')!.joinCode.maxSize = 4;
    as(ACCOUNTS.nour);
    const pending = db().memberships.find(
      (m) => m.studentId === 'u-yara' && m.state === 'pending',
    )!;
    expectCode(() => teams.decideJoinRequest(pending.id, true), 'TEAM_FULL');
  });
  it('only the leader can manage the code', () => {
    as(ACCOUNTS.omar);
    expectCode(() => teams.renewJoinCode('team-04'), 'FORBIDDEN');
  });
});
