# GradBridge Frontend

Web platform for the Faculty of Computers & Information, Kafrelsheikh University (2026/27).
React 18 + Vite + TypeScript, mock data behind a service layer (backend: NestJS, later).

## Run

```bash
npm install
cp .env.example .env     # VITE_USE_MOCK=true by default
npm run dev              # http://localhost:5173
```

| Script              | What it does                                              |
| ------------------- | --------------------------------------------------------- |
| `npm run dev`       | Vite dev server                                           |
| `npm run build`     | Type-check + production build                             |
| `npm run preview`   | Serve the production build                                |
| `npm run typecheck` | `tsc` with `strict: true`                                 |
| `npm run lint`      | ESLint (typescript, react-hooks, jsx-a11y), zero warnings |
| `npm run test`      | Vitest + React Testing Library + vitest-axe               |
| `npm run format`    | Prettier                                                  |

## Working on this repo

- `PROGRESS.md` is the source of truth for what is done. Start at the first task not marked `DONE`.
- Path alias: `@/` → `src/`.
- Features never import from other features. Shared UI lives in `src/components/ui`.
- Mock mode: `VITE_USE_MOCK=true`. Add `?fail=1` to any URL to simulate errors.
- Demo accounts (any email works with OTP `123456`) are listed on the Login page in mock mode.
- Wireframes (optional): `docs/wireframes/GradShark_UX_Wireframes_v7.html`.
