import { mkdirSync, writeFileSync } from 'node:fs';
import { expect, test, type Browser, type Page } from '@playwright/test';

/** Every page the journey opens, so a failure can show what each person was looking at. */
const opened = new Map<string, Page>();

/**
 * Main journey (master prompt appendix C / task 7.4), against the real backend:
 * visitor searches → student creates a project → teammate joins → tasks → weekly report → final submission
 * → doctor records the defense → student publishes → doctor approves → project is public
 * → company shows interest → student accepts → admin approves → company sees the status.
 */
const OTP = '123456';
const stamp = Date.now().toString(36);
const PROJECT = `E2E Room Finder ${stamp}`;
const MATE_EMAIL = `e2e.mate.${stamp}@fci.kfs.edu.eg`;
const MATE_NAME = 'Sara Eltest';

async function login(page: Page, email: string, dashboard: RegExp) {
  await page.goto('/login');
  await page.getByLabel(/^Email/).fill(email);
  await page.getByRole('button', { name: 'Send code' }).click();
  await page.getByLabel(/6-digit code/).fill(OTP);
  await page.getByRole('button', { name: 'Verify and log in' }).click();
  await page.waitForURL(dashboard);
}

/** Each person gets their own browser context, so sessions never mix. */
async function actor(browser: Browser, email: string, dashboard: RegExp) {
  const context = await browser.newContext({ baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:5173' });
  const page = await context.newPage();
  opened.set(email, page);
  await login(page, email, dashboard);
  return page;
}

async function selectByText(page: Page, label: RegExp, text: RegExp) {
  const select = page.getByLabel(label);
  const value = await select.locator('option').evaluateAll(
    (opts, src) => {
      const re = new RegExp(src);
      return (opts as HTMLOptionElement[]).find((o) => re.test(o.textContent ?? ''))?.value ?? '';
    },
    text.source,
  );
  expect(value, `option matching ${text}`).not.toBe('');
  await select.selectOption(value);
}

const inDays = (n: number) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);

test.afterEach(async ({ page }, info) => {
  if (info.status === info.expectedStatus) return;
  opened.set('visitor', page);
  for (const [who, p] of opened) {
    const snapshot = await p.locator('body').ariaSnapshot().catch(() => '(page closed)');
    const body = `${p.url()}\n\n${snapshot}`;
    await info.attach(`page-${who}.yml`, { body, contentType: 'text/plain' });
    mkdirSync('test-results/snapshots', { recursive: true });
    writeFileSync(`test-results/snapshots/${who}.yml`, body);
  }
});

test('main journey: from search to an approved company request', async ({ browser, page }) => {
  // 1. Visitor searches by problem and opens a project
  await page.goto('/');
  await page.getByRole('searchbox', { name: /Search by problem/ }).fill('clinic');
  await expect(page.getByText('1 project', { exact: true })).toBeVisible();
  await page.getByRole('link', { name: /CareConnect AI/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'CareConnect AI' })).toBeVisible();
  await expect(page.getByRole('main').getByRole('link', { name: 'Log in to show interest' })).toBeVisible();

  // 2. Student (no team yet) creates a project and gets a join code
  const leader = await actor(browser, 'student2@fci.kfs.edu.eg', /\/student\/dashboard/);
  await leader.goto('/student/projects/create');
  await leader.getByLabel(/^Project name/).fill(PROJECT);
  await leader.getByLabel(/^Field/).selectOption('Web');
  await selectByText(leader, /^Supervising doctor/, /Dalia/);
  await leader.getByRole('button', { name: 'Create project' }).click();
  await expect(leader.getByRole('heading', { level: 1, name: 'Your project is created' })).toBeVisible();
  const code = (await leader.getByText(/^[A-Z0-9]{6}$/).first().innerText()).trim();

  // 3. A new student registers and joins with the code; the leader accepts
  const mate = await browser.newContext({ baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:5173' }).then((c) => c.newPage());
  await mate.goto('/register');
  await mate.getByLabel(/^Your full name/).fill(MATE_NAME);
  await mate.getByLabel(/^College email/).fill(MATE_EMAIL);
  await mate.getByLabel(/^Department/).selectOption({ index: 1 });
  await mate.getByRole('button', { name: 'Create account and send code' }).click();
  await mate.getByLabel(/6-digit code/).fill(OTP);
  await mate.getByRole('button', { name: 'Verify and log in' }).click();
  await mate.waitForURL(/\/student\/dashboard/);
  await mate.goto('/student/projects/join');
  await mate.getByLabel(/^Team code/).fill(code);
  await mate.getByRole('button', { name: 'Send join request' }).click();
  await expect(mate.getByText(/Waiting for the leader/).first()).toBeVisible();

  await leader.goto('/student/team');
  await leader.getByRole('button', { name: `Accept ${MATE_NAME}` }).click();
  await expect(leader.getByText(MATE_NAME).first()).toBeVisible();

  // 4. The leader adds a task and finishes it with a note
  await leader.goto('/student/tasks');
  await leader.getByRole('button', { name: 'New task' }).first().click();
  await leader.getByLabel(/^Phase/).selectOption('Proposal');
  await leader.getByLabel(/^Title/).fill('Write the proposal');
  await leader.getByLabel(/^Due date/).fill(inDays(5));
  await leader.getByRole('button', { name: 'Create task' }).click();
  await expect(leader.getByText('Write the proposal').first()).toBeVisible();
  await leader.getByRole('button', { name: /^Update/ }).first().click();
  await leader.getByLabel(/^Status/).selectOption('done');
  await leader.getByLabel(/Completion note/).fill('Proposal written and reviewed with the team.');
  await leader.getByRole('button', { name: 'Save update' }).click();
  await expect(leader.getByText(/1 of 1 tasks done/).first()).toBeVisible();

  // 5. Weekly report
  await leader.goto('/student/reports/weekly');
  await leader.getByLabel(/^Anything else you completed/).fill('Wrote and reviewed the proposal');
  await leader.getByLabel(/^Next week/).fill('Start the design');
  await leader.getByRole('button', { name: 'Send report' }).click();
  await expect(leader.getByText('Report sent').first()).toBeVisible();

  // 6. The doctor accepts the supervision request
  const doctor = await actor(browser, 'doctor@fci.kfs.edu.eg', /\/doctor\/dashboard/);
  await doctor.goto('/doctor/requests');
  await doctor.getByRole('button', { name: new RegExp(PROJECT) }).first().click();
  await doctor.getByRole('button', { name: 'Accept', exact: true }).click();
  await expect(doctor.getByText(/accepted/i).first()).toBeVisible();

  // 7. Final submission
  await leader.goto('/student/reports/final');
  await leader.getByRole('button', { name: 'Submit final project' }).first().click();
  await leader.getByRole('dialog').getByRole('button', { name: 'Submit final project' }).click();
  await expect(leader.getByText(/submitted/i).first()).toBeVisible();

  // 8. The doctor records the defense
  await doctor.goto('/doctor/defense');
  const row = doctor.getByRole('row', { name: new RegExp(PROJECT) });
  await row.getByRole('button', { name: 'Record defense' }).click();
  const sheet = doctor.getByRole('dialog');
  await sheet.getByLabel(/^Result/).selectOption('passed');
  await sheet.getByLabel(/^Notes/).fill('Clear demo and good answers.');
  await sheet.getByRole('button', { name: 'Save defense result' }).click();
  await expect(doctor.getByRole('dialog')).toBeHidden();
  await expect(doctor.getByRole('cell', { name: /Passed/ }).first()).toBeVisible();

  // 9. The student completes the publishing wizard
  await leader.goto('/student/publish');
  await leader.getByLabel(/^The problem/).fill('Students cannot find a free room quickly during exam weeks.');
  await leader.getByLabel(/^Your solution/).fill('A map that shows which rooms are free right now and lets teams book them.');
  await leader.getByLabel(/^Technologies/).fill('React, Node.js');
  await leader.getByLabel('Result 1 label').fill('Rooms found');
  await leader.getByLabel('Result 1 value').fill('95%');
  await leader.getByRole('button', { name: 'Next' }).click(); // files (optional)
  await leader.getByRole('button', { name: 'Next' }).click(); // privacy
  await leader
    .getByLabel(/^Public/)
    .check({ timeout: 8000 })
    .catch(async (e) => {
      console.log(`WIZARD STATE\n${await leader.locator('main').ariaSnapshot()}`);
      throw e;
    });
  await leader.getByRole('button', { name: 'Next' }).click(); // review
  await leader.getByLabel(/I agree to publish/).check();
  await leader.getByRole('button', { name: 'Submit for review' }).click();
  await expect(leader.getByText(/Waiting for your supervisor/).first()).toBeVisible();

  // 10. The doctor approves and publishes
  await doctor.goto('/doctor/reviews');
  await doctor.getByRole('button', { name: new RegExp(PROJECT) }).first().click();
  await doctor.getByRole('button', { name: 'Approve and publish' }).click();
  await expect(doctor.getByText(/published/i).first()).toBeVisible();

  // 11. The project is public: a visitor finds it
  await page.goto('/');
  await page.getByRole('searchbox', { name: /Search by problem/ }).fill(PROJECT);
  await expect(page.getByRole('link', { name: new RegExp(PROJECT) })).toBeVisible();
  const href = await page.getByRole('link', { name: new RegExp(PROJECT) }).getAttribute('href');

  // 12. A verified company shows interest
  const company = await actor(browser, 'company@nilehealth.example', /\/company\/dashboard/);
  await company.goto(href!);
  await company.getByRole('button', { name: /I’m interested/ }).click();
  await company.getByRole('dialog').getByRole('button', { name: 'Send interest request' }).click();
  await expect(company.getByText('Interest request sent').first()).toBeVisible();

  // 13. The student team accepts the contact
  await leader.goto('/student/opportunities/interest');
  await leader.getByRole('button', { name: /Nile Health Labs/ }).first().click();
  await leader.getByRole('button', { name: 'Accept contact' }).click();
  await expect(leader.getByText(/Answer recorded/).first()).toBeVisible();

  // 14. The admin approves the request
  const admin = await actor(browser, 'admin@fci.kfs.edu.eg', /\/admin\/dashboard/);
  await admin.goto('/admin/requests');
  await admin.getByRole('button', { name: new RegExp(PROJECT) }).first().click();
  await admin.getByRole('button', { name: 'Approve request' }).click();
  await expect(admin.getByText(/approved/i).first()).toBeVisible();

  // 15. The company sees the status, and never any student contact details
  await company.goto('/company/requests');
  await expect(company.getByText('Approved').first()).toBeVisible();
  await expect(company.getByRole('main')).not.toContainText('@fci.kfs.edu.eg');
});
