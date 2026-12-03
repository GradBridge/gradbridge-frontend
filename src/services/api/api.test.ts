import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { projectsApi, authApi, notificationsApi } from './index';
import { AppError } from '@/types';
import { freshDb } from '../mock/testing';

beforeEach(() => {
  freshDb();
  window.history.pushState({}, '', '/');
});

describe('api layer (mock mode)', () => {
  it('resolves typed data through the mock', async () => {
    const page = await projectsApi.listProjects({ field: 'AI' });
    expect(page.items.length).toBeGreaterThan(0);
    expect(page.items.every((p) => p.field === 'AI')).toBe(true);
  });

  it('returns clones, so UI code cannot mutate the db', async () => {
    const a = await projectsApi.getPublicProject('p-1');
    a.name = 'Changed';
    expect((await projectsApi.getPublicProject('p-1')).name).toBe('CareConnect AI');
  });

  it('login flow sets the mock session and notifications follow the user', async () => {
    await authApi.requestOtp('student@fci.kfs.edu.eg');
    const user = await authApi.verifyOtp('student@fci.kfs.edu.eg', '123456');
    expect(user.role).toBe('student');
    expect(await notificationsApi.getUnreadCount()).toBe(2);
  });

  it('?fail=1 makes some calls fail with a network AppError and never mutates', async () => {
    window.history.pushState({}, '', '/?fail=1');
    const rnd = vi.spyOn(Math, 'random').mockReturnValue(0.01);
    await expect(projectsApi.listProjects()).rejects.toBeInstanceOf(AppError);
    await expect(projectsApi.listProjects()).rejects.toMatchObject({ code: 'NETWORK' });
    rnd.mockRestore();
  });
});

describe('services/api/README.md', () => {
  it('lists every exported api function', () => {
    const dir = __dirname;
    const readme = readFileSync(join(dir, 'README.md'), 'utf8');
    const missing: string[] = [];
    for (const f of readdirSync(dir).filter(
      (x) =>
        x.endsWith('.ts') &&
        !x.includes('test') &&
        !['index.ts', 'client.ts', 'http.ts'].includes(x),
    )) {
      const src = readFileSync(join(dir, f), 'utf8');
      for (const m of src.matchAll(/export function (\w+)\(/g))
        if (!readme.includes(`\`${m[1]}\``)) missing.push(`${f}:${m[1]}`);
    }
    expect(missing).toEqual([]);
  });
});
