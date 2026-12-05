# Release checklist (task 7.5)

Tick each line when it is true for the build you are about to hand over. Last full pass: see `INTEGRATION.md`.

## Code health
- [ ] `scripts/check.sh` passes (typecheck, lint with 0 warnings, all unit/component tests, production build).
- [ ] Backend: `npm test` and `npm run check:shapes` pass (same demo seed as the frontend: `scripts/sync-frontend-seed.sh`).
- [ ] `docs/API_CONTRACT.md` is the file currently in `gradbridge-api/API_CONTRACT.md` (copy it again after any backend change).
- [ ] `npm run check:size` passes (see budgets below).

## End to end
- [ ] Backend running with a freshly seeded database; frontend built with `VITE_USE_MOCK=false`.
- [ ] `E2E_BASE_URL=... E2E_API_DIR=../gradbridge-api npx playwright test` passes (main journey, see `docs/E2E.md`).
- [ ] `node scripts/audit-ui.mjs --base <url>` reports 0 overflow, 0 small controls, 0 small text, 0 axe violations (`docs/audits/`).
- [ ] Mock mode still works: `VITE_USE_MOCK=true npm run dev`, log in with the demo accounts.

## Build size (budgets are gzip, checked by `scripts/check-size.mjs`)
| Asset | Budget |
|---|---|
| Entry JavaScript (`index-*.js`) | 160 KB |
| Any other JavaScript chunk | 80 KB |
| Total CSS | 40 KB |
| Fonts | Inter 400/500/600/700, latin only |

## Environment (frontend)
| Variable | Meaning | Default |
|---|---|---|
| `VITE_USE_MOCK` | `true` = in-memory demo data, no backend needed; `false` = real REST API | `true` |
| `VITE_API_URL` | Backend base URL including `/api` | `http://localhost:3000/api` |
Both are read at **build time**. Never put secrets in `VITE_*` variables.

## Environment (backend)
| Variable | Meaning |
|---|---|
| `DATABASE_URL` | SQLite file for the demo (`file:./dev.db`) |
| `PORT` | default 3000 |
| `DEV_FIXED_OTP` | `true` accepts the code 123456 for everyone. **Demo only. Must be false or unset anywhere real.** |
| `SESSION_TTL_HOURS` | token lifetime, default 168 |

## Security and privacy (demo scope)
- [ ] `DEV_FIXED_OTP` is true only on the demo machine.
- [ ] The dev-only role switcher and `/dev/ui` are absent from the production build (`import.meta.env.DEV` only).
- [ ] Public and company responses contain no student email (backend `check:shapes` privacy scan: 0 leaked).
- [ ] Tokens live in `sessionStorage` and are sent as `Authorization: Bearer`; a 401 logs the user out.

## Known gaps before a real launch (not done here)
- Real email sender for the OTP (today the code is fixed or printed in the server log).
- PostgreSQL instead of SQLite, migrations, backups.
- Rate limiting, HTTPS, CORS restricted to the real origin, secure headers, log retention.
- A manual screen-reader and keyboard pass (see `docs/audits/6.2-accessibility-audit.md`) and a visual review against the wireframes.
- Arabic and right-to-left layout (the CSS already uses logical properties).
