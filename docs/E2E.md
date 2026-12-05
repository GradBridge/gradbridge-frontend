# End-to-end tests (Playwright)

They run against the REAL backend, never the mock.

1. Start the backend (`gradbridge-api`: `npm run build && npm start`, port 3000, `DEV_FIXED_OTP=true`).
2. Start the frontend against it: `VITE_USE_MOCK=false VITE_API_URL=http://localhost:3000/api npm run dev -- --port 5299`.
3. Run: `E2E_BASE_URL=http://localhost:5299 E2E_API_DIR=../gradbridge-api npx playwright test`.
   `E2E_API_DIR` makes the run re-seed the database first (`npm run seed` in the backend), so it always starts from the demo data.
   Without it, re-seed by hand before every run: the journey creates a project, a student and a contact request.

On a failure the test writes what each person was looking at to `test-results/snapshots/<email>.yml`.
Browsers: `npx playwright install chromium` (or set `PLAYWRIGHT_BROWSERS_PATH`).
