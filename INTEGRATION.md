# INTEGRATION (frontend + backend)

Running log of the integration work. Newest step last. Repos: `gradshark` (frontend) and `gradshark-api` (backend).
This file is kept identical in both repos.

## Status
- [x] 1. Backend setup. `npm i` needs two workarounds here (no internet except the npm registry):
  `npm i --ignore-scripts`, then `npm_config_nodedir=/usr npm rebuild better-sqlite3` (builds the native module from local Node headers),
  then `PRISMA_SCHEMA_ENGINE_BINARY=/bin/true npx prisma generate`, `npm run db:init`, `npm run seed`.
  Result: 272 backend tests pass, `check:shapes` reports no differences (131 shapes, 11 enums, 0 leaked e-mails).
- [x] 2. Seed sync. `scripts/sync-frontend-seed.sh ../gradshark/src` produced no diff (the vendored seed already equals the frontend seed). Re-seeded: 70 users, 18 projects, 87 tasks. Tests and `check:shapes` still green.
