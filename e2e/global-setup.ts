import { execSync } from 'node:child_process';

/** Re-seeds the backend database so the journey always starts from the same demo data. */
export default function globalSetup() {
  const dir = process.env.E2E_API_DIR;
  if (!dir) {
    console.warn('E2E_API_DIR is not set: assuming the backend database is freshly seeded.');
    return;
  }
  execSync('npm run seed', { cwd: dir, stdio: 'inherit' });
}
