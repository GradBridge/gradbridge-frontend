// UI audit (tasks 6.1 to 6.4). Runs against a running frontend (+ backend when VITE_USE_MOCK=false).
//   node scripts/audit-ui.mjs [--base http://localhost:5173] [--out docs/audits/ui-audit.json] [--roles student,admin]
// Per route and viewport it records: horizontal overflow, controls under 44x44, text under 12px,
// axe violations, h1 count, "Coming soon" leftovers, and pages with more than one primary button.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname } from 'node:path';
import { chromium } from '@playwright/test';

const require = createRequire(import.meta.url);
const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i > -1 ? process.argv[i + 1] : d; };
const BASE = arg('base', 'http://localhost:5173');
const OUT = arg('out', 'docs/audits/ui-audit.json');
const ONLY = arg('roles', '')?.split(',').filter(Boolean);
const axeSource = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');

const ACCOUNTS = {
  visitor: null,
  student: 'student@fci.kfs.edu.eg',
  student2: 'student2@fci.kfs.edu.eg',
  doctor: 'doctor@fci.kfs.edu.eg',
  company: 'company@nilehealth.example',
  newco: 'newco@example.com',
  admin: 'admin@fci.kfs.edu.eg',
};
const PUBLIC = ['/', '/projects/p-1', '/challenges', '/challenges/ch-1', '/about', '/login', '/register'];
const ROUTES = {
  visitor: PUBLIC,
  student: ['/student/dashboard', '/student/projects/join', '/student/overview', '/student/tasks', '/student/team', '/student/progress/overview', '/student/progress/timeline', '/student/progress/participation', '/student/chat', '/student/qa', '/student/reports/weekly', '/student/reports/final', '/student/publish', '/student/privacy', '/student/opportunities/interest', '/student/opportunities/challenges', '/notifications', '/settings'],
  student2: ['/student/dashboard', '/student/projects/create', '/student/projects/join'],
  doctor: ['/doctor/dashboard', '/doctor/requests', '/doctor/projects', '/doctor/projects/team-04', '/doctor/reports', '/doctor/meetings', '/doctor/reviews', '/doctor/defense', '/notifications', '/settings'],
  company: ['/company/dashboard', '/company/projects', '/company/requests', '/company/challenges', '/company/verification', '/company/job-fairs', '/company/preview/qr-careconnect', '/projects/p-1', '/notifications', '/settings'],
  newco: ['/company/dashboard', '/company/verification'],
  admin: ['/admin/dashboard', '/admin/users', '/admin/companies', '/admin/doctors', '/admin/projects', '/admin/requests', '/admin/events', '/admin/reports', '/admin/audit', '/settings'],
};
const VIEWPORTS = [[1280, 900], [768, 900], [390, 800], [320, 700]];

/** Runs inside the page. */
function measure() {
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return false;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none') return false;
    if (el.closest('[aria-hidden="true"]') && !el.matches('input')) return false;
    if (el.classList.contains('sr-only') || el.closest('.sr-only') || el.classList.contains('skip-link')) return false;
    return true;
  };
  const name = (el) => (el.getAttribute('aria-label') || el.textContent || el.getAttribute('placeholder') || el.tagName).trim().slice(0, 28);
  const small = [];
  document.querySelectorAll('button, a[href], select, textarea, input:not([type=hidden]), [role=tab], [role=switch], [role=menuitem]').forEach((el) => {
    if (!visible(el) && !el.matches('input[type=radio],input[type=checkbox]')) return;
    let box = el.getBoundingClientRect();
    if (el.matches('input[type=radio],input[type=checkbox]')) {
      const l = el.closest('label');
      if (l) box = l.getBoundingClientRect();
      else if (!box.width) return;
    }
    if (box.height < 43.5 || box.width < 43.5) small.push(`${name(el)} ${Math.round(box.width)}x${Math.round(box.height)}`);
  });
  const tiny = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (!n.nodeValue.trim()) continue;
    const el = n.parentElement;
    if (!el || !visible(el)) continue;
    const fs = parseFloat(getComputedStyle(el).fontSize);
    if (fs < 11.99) tiny.push(`${n.nodeValue.trim().slice(0, 24)} ${fs}px`);
  }
  // primary buttons: the cta fill colour
  const cta = getComputedStyle(document.documentElement).getPropertyValue('--cta').trim();
  const probe = document.createElement('i'); probe.style.color = cta; document.body.appendChild(probe);
  const ctaRgb = getComputedStyle(probe).color; probe.remove();
  const primary = [...document.querySelectorAll('main button, main a')].filter((el) => visible(el) && getComputedStyle(el).backgroundColor === ctaRgb && !el.closest('[role=dialog]')).map(name);
  return {
    overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    scrollW: document.documentElement.scrollWidth,
    small: [...new Set(small)].slice(0, 8), smallCount: small.length,
    tiny: [...new Set(tiny)].slice(0, 6), tinyCount: tiny.length,
    h1: document.querySelectorAll('h1').length,
    comingSoon: document.body.textContent.includes('Coming soon') && !document.body.textContent.includes('coming soon)'),
    primary,
  };
}

async function login(browser, email) {
  const ctx = await browser.newContext({ baseURL: BASE, viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  await page.goto('/login');
  await page.getByLabel(/^Email/).fill(email);
  await page.getByRole('button', { name: 'Send code' }).click();
  await page.getByLabel(/6-digit code/).fill('123456');
  await page.getByRole('button', { name: 'Verify and log in' }).click();
  await page.waitForURL(/\/(student|doctor|company|admin)\/dashboard/);
  const store = await page.evaluate(() => ({ user: sessionStorage.getItem('gradbridge.user'), token: sessionStorage.getItem('gradbridge.token') }));
  await ctx.close();
  return store;
}

const results = [];
const browser = await chromium.launch();
for (const [role, email] of Object.entries(ACCOUNTS)) {
  if (ONLY.length && !ONLY.includes(role)) continue;
  const store = email ? await login(browser, email) : null;
  const ctx = await browser.newContext({ baseURL: BASE, viewport: { width: 1280, height: 900 } });
  if (store) await ctx.addInitScript((s) => { sessionStorage.setItem('gradbridge.user', s.user); sessionStorage.setItem('gradbridge.token', s.token); }, store);
  const page = await ctx.newPage();
  for (const route of ROUTES[role]) {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(route);
    await page.locator('h1').first().waitFor({ timeout: 12000 }).catch(() => {});
    await page.waitForTimeout(700);
    const row = { role, route, viewports: {} };
    for (const [w, h] of VIEWPORTS) {
      await page.setViewportSize({ width: w, height: h });
      await page.waitForTimeout(250);
      row.viewports[w] = await page.evaluate(measure);
    }
    // axe at desktop and phone width
    for (const w of [1280, 390]) {
      await page.setViewportSize({ width: w, height: 800 });
      await page.waitForTimeout(200);
      await page.evaluate(axeSource);
      const axe = await page.evaluate(async () => {
        const r = await window.axe.run(document, { resultTypes: ['violations'] });
        return r.violations.map((v) => `${v.id} (${v.nodes.length})`);
      });
      (row.axe ??= {})[w] = axe;
    }
    results.push(row);
    console.log(`${role} ${route} done`);
  }
  await ctx.close();
}
await browser.close();

mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, JSON.stringify({ base: BASE, date: new Date().toISOString(), results }, null, 2));

// summary
let overflow = 0, small = 0, tiny = 0, axe = 0, h1 = 0, soon = 0, multi = 0;
const lines = [];
for (const r of results) {
  const notes = [];
  for (const [w, m] of Object.entries(r.viewports)) {
    if (m.overflow) { overflow++; notes.push(`overflow@${w}(${m.scrollW})`); }
    if (m.smallCount) { small++; notes.push(`small@${w}: ${m.small.slice(0, 3).join(', ')}`); }
    if (m.tinyCount) { tiny++; notes.push(`tiny@${w}: ${m.tiny.slice(0, 2).join(', ')}`); }
  }
  const m0 = r.viewports[1280];
  if (m0.h1 !== 1) { h1++; notes.push(`h1=${m0.h1}`); }
  if (m0.comingSoon) { soon++; notes.push('Coming soon'); }
  if (m0.primary.length > 1) { multi++; notes.push(`primary x${m0.primary.length}: ${m0.primary.join(' | ')}`); }
  for (const [w, v] of Object.entries(r.axe)) if (v.length) { axe++; notes.push(`axe@${w}: ${v.join(', ')}`); }
  if (notes.length) lines.push(`- ${r.role} ${r.route}: ${notes.join(' ; ')}`);
}
console.log(`\nPAGES ${results.length}  overflow ${overflow}  small-controls ${small}  tiny-text ${tiny}  axe ${axe}  h1 ${h1}  coming-soon ${soon}  multi-primary ${multi}`);
console.log(lines.join('\n') || 'NO ISSUES');
writeFileSync(OUT.replace('.json', '.txt'), `PAGES ${results.length}\noverflow ${overflow}\nsmall-controls ${small}\ntiny-text ${tiny}\naxe ${axe}\nh1 ${h1}\ncoming-soon ${soon}\nmulti-primary ${multi}\n\n${lines.join('\n')}\n`);
