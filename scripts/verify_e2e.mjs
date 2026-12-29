import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { launchChromium } from './_browser.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SOLUTION_DIR = path.join(ROOT, 'solution');
const PORT = 4173;
const URL = `http://127.0.0.1:${PORT}`;

function startPreview() {
  const viteBin = path.join(SOLUTION_DIR, 'node_modules', 'vite', 'bin', 'vite.js');
  return spawn(process.execPath, [viteBin, 'preview', '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'], {
    cwd: SOLUTION_DIR,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
}

async function waitForServer(url, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`Preview server timeout at ${url}`);
}

if (!fs.existsSync(path.join(SOLUTION_DIR, 'dist/index.html'))) {
  console.error('[FAIL] solution/dist/index.html missing. Run `cd solution && npm run build` first.');
  process.exit(1);
}

const server = startPreview();
let browser;
try {
  await waitForServer(URL);
  browser = await launchChromium();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();

  const consoleErrors = [];
  const pageErrors = [];
  const failedReqs = [];
  const externalReqs = [];

  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
  page.on('pageerror', (e) => pageErrors.push(String(e)));
  page.on('request', (req) => {
    const u = req.url();
    if (!u.startsWith(URL) && !u.startsWith('data:')) externalReqs.push(u);
  });
  page.on('response', (res) => { if (res.status() >= 400) failedReqs.push(`${res.status()} ${res.url()}`); });

  // Round 1: initial render & 4 choreographed scenes at t=0, 200, 300, 600
  await page.goto(`${URL}/?t=0&reduced=0`, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);

  for (const tid of ['scene-segmented', 'scene-stagger', 'scene-morph', 'scene-badge']) {
    const visible = await page.locator(`[data-testid="${tid}"]`).isVisible();
    if (!visible) throw new Error(`Scene not visible: ${tid}`);
  }

  // Round 2: keyframe jumps
  await page.click('[data-testid="jump-200"]');
  const t200 = await page.locator('[data-testid="time-readout"]').textContent();
  if (!t200?.includes('200')) throw new Error(`Expected t=200ms, got ${t200}`);
  const pill200 = Number(await page.locator('[data-testid="seg-pill"]').getAttribute('data-overshoot-px'));
  if (!(pill200 > 18)) throw new Error(`Expected spring overshoot > 18px at 200ms, got ${pill200}`);

  await page.click('[data-testid="jump-300"]');
  const badge300 = await page.locator('[data-testid="action-badge"]').getAttribute('data-phase');
  if (badge300 !== 'validating') throw new Error(`Expected validating badge at 300ms, got ${badge300}`);

  await page.click('[data-testid="jump-600"]');
  const badge600 = await page.locator('[data-testid="action-badge"]').getAttribute('data-phase');
  if (badge600 !== 'verified') throw new Error(`Expected verified badge at 600ms, got ${badge600}`);

  // Round 2: interactive segment click, morph toggle, slow-mo 0.25x, reduced motion, overlay diff + grid
  await page.click('[data-testid="speed-025"]');
  await page.click('[data-testid="seg-btn-3"]');
  await page.waitForTimeout(160);
  await page.click('[data-testid="play-toggle"]'); // pause
  await page.click('[data-testid="morph-toggle"]');
  await page.waitForTimeout(120);

  await page.click('[data-testid="reduced-motion-toggle"]');
  await page.click('[data-testid="jump-200"]');
  const pillReducedOver = Number(await page.locator('[data-testid="seg-pill"]').getAttribute('data-overshoot-px'));
  if (pillReducedOver !== 0) throw new Error(`Expected 0px overshoot in reduced motion, got ${pillReducedOver}`);

  // Overlay + Diff + 12-Col Grid
  await page.locator('[data-testid="overlay-opacity-slider"]').fill('50');
  await page.locator('[data-testid="overlay-opacity-slider"]').dispatchEvent('input');
  await page.click('[data-testid="overlay-diff-toggle"]');
  await page.click('[data-testid="grid-toggle"]');
  const overlayVisible = await page.locator('[data-testid="ref-overlay-img"]').isVisible();
  const gridVisible = await page.locator('[data-testid="grid-overlay"]').isVisible();
  if (!overlayVisible || !gridVisible) throw new Error('Overlay or 12-Col Grid failed to render');

  if (consoleErrors.length || pageErrors.length || failedReqs.length || externalReqs.length) {
    throw new Error(JSON.stringify({ consoleErrors, pageErrors, failedReqs, externalReqs }));
  }

  console.log(JSON.stringify({
    check: 'verify_e2e',
    status: 'PASS',
    preview_url: URL,
    rounds_verified: ['r1_spring_and_stagger_replica', 'r2_scrubber_and_accessibility'],
    overshoot_at_200ms_px: pill200,
    reduced_motion_overshoot_px: pillReducedOver,
    console_errors: 0,
    page_errors: 0,
    http_errors: 0,
    external_requests: 0,
  }, null, 2));
} finally {
  if (browser) await browser.close();
  server.kill();
}
