# PROGRESS

## Status board
| Task | Title | Status (TODO / IN PROGRESS / DONE) | Commit | Notes |
|---|---|---|---|---|
| 0.1 | Scaffold & tooling | DONE | 3c32b3e | Vite+React+TS, ESLint/Prettier, Vitest+axe, alias @/ |
| 0.2 | Styles | DONE | pending | variables/globals/responsive css, docs/contrast.md (all pairs PASS), Inter via fontsource |
| 0.3 | UI component library | TODO | | |
| 0.4 | Types, mock db, services | TODO | | |
| 0.5 | Auth context, guards, router | TODO | | |
| 0.6 | Layouts (the shell) | TODO | | |
| 0.7 | Shared patterns | TODO | | |
| 1.1 | Home / Browse + search + empty state | TODO | | |
| 1.2 | Project details | TODO | | |
| 1.3 | Open challenges (public) | TODO | | |
| 1.4 | About | TODO | | |
| 1.5 | Auth: register, login, OTP | TODO | | |
| 1.6 | Notifications and Profile & Settings | TODO | | |
| 2.1 | Student dashboard | TODO | | |
| 2.2 | Create project and Join team | TODO | | |
| 2.3 | Team: members and join requests | TODO | | |
| 2.4 | Tasks | TODO | | |
| 2.5 | Progress: overview, timeline, participation | TODO | | |
| 2.6 | Communication: chat and Q&A | TODO | | |
| 2.7 | Weekly report | TODO | | |
| 2.8 | Final submission | TODO | | |
| 2.9 | Upload wizard | TODO | | |
| 2.10 | Privacy settings and withdraw | TODO | | |
| 2.11 | Opportunities | TODO | | |
| 3.1 | Doctor dashboard | TODO | | |
| 3.2 | Supervision requests | TODO | | |
| 3.3 | Progress tracking | TODO | | |
| 3.4 | Meetings | TODO | | |
| 3.5 | Project reviews | TODO | | |
| 3.6 | Defense results | TODO | | |
| 4.1 | Company dashboard | TODO | | |
| 4.2 | Saved projects, shortlist and compare | TODO | | |
| 4.3 | Contact requests | TODO | | |
| 4.4 | Challenges and proposals | TODO | | |
| 4.5 | Verification status | TODO | | |
| 4.6 | Job fairs and QR preview | TODO | | |
| 5.1 | College dashboard | TODO | | |
| 5.2 | Users | TODO | | |
| 5.3 | Company verification | TODO | | |
| 5.4 | Doctor accounts and Audit | TODO | | |
| 5.5 | Projects | TODO | | |
| 5.6 | Requests: contact requests and challenge reviews | TODO | | |
| 5.7 | Events | TODO | | |
| 5.8 | Reports | TODO | | |
| 6.1 | Responsive audit | TODO | | |
| 6.2 | Accessibility audit | TODO | | |
| 6.3 | States audit | TODO | | |
| 6.4 | Copy and consistency pass | TODO | | |
| 7.1 | API contract | TODO | | |
| 7.2 | Real HTTP layer | TODO | | |
| 7.3 | Switch and fix | TODO | | |
| 7.4 | End-to-end tests (Playwright) | TODO | | |
| 7.5 | Release checklist | TODO | | |

## Current position
Next task to start: 0.3
If IN PROGRESS: nothing yet.

## Decisions (why, who/when)
- 2026-11-25: Vite pinned to 6, Vitest to 3, `@testing-library/jest-dom` to 6, `@eslint/js` to 9 (newer majors have conflicting peer ranges with the locked toolchain).

## Conventions discovered (naming, helpers other sessions must reuse)
- Path alias `@/` → `src/`. Feature area folders each have an `index.ts`.

## Open questions / wireframe conflicts
- `docs/wireframes/GradShark_UX_Wireframes_v7.html` is not in the repo, so the text of the master prompt is followed.

## Fixes

## Known issues / tech debt
