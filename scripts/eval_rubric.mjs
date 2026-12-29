import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import pixelmatch from 'pixelmatch';
import { PNG } from 'pngjs';
import { launchChromium } from './_browser.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SOLUTION_DIR = path.join(ROOT, 'solution');
const PORT = 4174;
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

function comparePng(bufA, bufB) {
  const a = PNG.sync.read(bufA);
  const b = PNG.sync.read(bufB);
  if (a.width !== b.width || a.height !== b.height) return { mismatchPct: 100 };
  const diff = new PNG({ width: a.width, height: a.height });
  const diffPixels = pixelmatch(a.data, b.data, diff.data, a.width, a.height, { threshold: 0.1 });
  return { mismatchPct: Number(((diffPixels / (a.width * a.height)) * 100).toFixed(4)), diffPixels };
}

function parseRgb(str) {
  const m = String(str || '').match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
}

function hexToRgb(hex) {
  const c = hex.replace('#', '');
  return [parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4, 6), 16)];
}

function rgbClose(actualStr, targetHex, tol = 2) {
  const a = parseRgb(actualStr);
  const b = hexToRgb(targetHex);
  return Boolean(a && a.every((v, i) => Math.abs(v - b[i]) <= tol));
}

const spec = JSON.parse(fs.readFileSync(path.join(ROOT, 'inputs/motion_curves.json'), 'utf8'));
const rubric = JSON.parse(fs.readFileSync(path.join(ROOT, 'rubric/rubric.json'), 'utf8'));
const results = {};

const server = startPreview();
let browser;
try {
  await waitForServer(URL);
  browser = await launchChromium();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();

  const consoleErrors = [];
  const pageErrors = [];
  const httpErrors = [];
  const externalReqs = [];

  page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
  page.on('pageerror', (e) => pageErrors.push(String(e)));
  page.on('request', (req) => {
    const u = req.url();
    if (!u.startsWith(URL) && !u.startsWith('data:')) externalReqs.push(u);
  });
  page.on('response', (res) => { if (res.status() >= 400) httpErrors.push(`${res.status()} ${res.url()}`); });

  // Capture live screenshots at t=0, 300, 600
  const shots = {};
  const pmScores = {};
  for (const t of [0, 300, 600]) {
    await page.goto(`${URL}/?t=${t}&reduced=0`, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(60);
    shots[t] = await page.screenshot({ fullPage: false });
    const refBuf = fs.readFileSync(path.join(ROOT, `inputs/ref_t${t}.png`));
    pmScores[`t_${t}ms`] = comparePng(shots[t], refBuf).mismatchPct;
  }

  // V-01: 3-timestamp pixelmatch < 2.0%
  results['V-01'] = {
    passed: Object.values(pmScores).every((v) => v < 2.0),
    detail: pmScores,
  };

  // V-02: Non-trivial visual progression between t=0, t=300, t=600
  const diff0_300 = comparePng(shots[0], shots[300]).mismatchPct;
  const diff300_600 = comparePng(shots[300], shots[600]).mismatchPct;
  results['V-02'] = {
    passed: diff0_300 > 1.5 && diff300_600 > 1.0,
    detail: { diff_0_to_300_pct: diff0_300, diff_300_to_600_pct: diff300_600 },
  };

  // V-03: Self-hosted Inter & IBM Plex Mono loaded
  const fontInfo = await page.evaluate(async () => {
    await document.fonts.ready;
    const loaded = [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family);
    const titleFont = getComputedStyle(document.querySelector('.brand-title')).fontFamily;
    const monoFont = getComputedStyle(document.querySelector('[data-testid="time-readout"]')).fontFamily;
    return { loaded: [...new Set(loaded)], titleFont, monoFont };
  });
  results['V-03'] = {
    passed: fontInfo.titleFont.includes('Inter') && fontInfo.monoFont.includes('IBM Plex Mono') && fontInfo.loaded.some((f) => f.includes('Inter')),
    detail: fontInfo,
  };

  // V-04: Design system color token accuracy
  await page.goto(`${URL}/?t=0&reduced=0`, { waitUntil: 'networkidle' });
  const c0 = await page.evaluate(() => ({
    canvas: getComputedStyle(document.querySelector('.studio-shell')).backgroundColor,
    card: getComputedStyle(document.querySelector('.scene-card')).backgroundColor,
    pill: getComputedStyle(document.querySelector('[data-testid="seg-pill"]')).backgroundColor,
    idleBadge: getComputedStyle(document.querySelector('[data-testid="action-badge"]')).backgroundColor,
  }));
  await page.click('[data-testid="jump-600"]');
  const c600 = await page.evaluate(() => ({
    verifiedBadge: getComputedStyle(document.querySelector('[data-testid="action-badge"]')).backgroundColor,
  }));
  results['V-04'] = {
    passed:
      rgbClose(c0.canvas, '#F7F8FA') &&
      rgbClose(c0.card, '#FFFFFF') &&
      rgbClose(c0.pill, '#2563EB') &&
      rgbClose(c0.idleBadge, '#0F172A') &&
      rgbClose(c600.verifiedBadge, '#059669'),
    detail: { ...c0, ...c600 },
  };

  // V-05: Spring waveform SVG & advancing playhead
  await page.click('[data-testid="jump-0"]');
  const cx0 = Number(await page.locator('[data-testid="scene-segmented"] svg circle').getAttribute('cx'));
  await page.click('[data-testid="jump-600"]');
  const cx600 = Number(await page.locator('[data-testid="scene-segmented"] svg circle').getAttribute('cx'));
  const pathCount = await page.locator('[data-testid="scene-segmented"] svg path').count();
  results['V-05'] = {
    passed: pathCount >= 2 && cx600 - cx0 > 400,
    detail: { pathCount, cx0, cx600 },
  };

  // V-06: Stagger wave gradient at t=200ms and full 1.0 at t=600ms
  await page.click('[data-testid="jump-200"]');
  const op200 = await page.evaluate(() =>
    Array.from({ length: 6 }, (_, i) => Number(getComputedStyle(document.querySelector(`[data-testid="stagger-tile-${i}"]`)).opacity)),
  );
  await page.click('[data-testid="jump-600"]');
  const op600 = await page.evaluate(() =>
    Array.from({ length: 6 }, (_, i) => Number(getComputedStyle(document.querySelector(`[data-testid="stagger-tile-${i}"]`)).opacity)),
  );
  results['V-06'] = {
    passed: op200[0] > op200[3] && op200[3] > op200[5] && op200[5] === 0 && op600.every((v) => Math.abs(v - 1) < 0.01),
    detail: { op200, op600 },
  };

  // V-07: Shared-element morph detail crossfade
  await page.click('[data-testid="jump-0"]');
  const dOp0 = Number(await page.evaluate(() => getComputedStyle(document.querySelector('[data-testid="morph-detail"]')).opacity));
  await page.click('[data-testid="jump-600"]');
  const dOp600 = Number(await page.evaluate(() => getComputedStyle(document.querySelector('[data-testid="morph-detail"]')).opacity));
  results['V-07'] = {
    passed: dOp0 === 0 && Math.abs(dOp600 - 1) < 0.01,
    detail: { detailOpacity0: dOp0, detailOpacity600: dOp600 },
  };

  // V-08: Reference overlay + Diff + 12-Col Grid
  await page.locator('[data-testid="overlay-opacity-slider"]').fill('50');
  await page.locator('[data-testid="overlay-opacity-slider"]').dispatchEvent('input');
  await page.click('[data-testid="overlay-diff-toggle"]');
  await page.click('[data-testid="grid-toggle"]');
  const overlayInfo = await page.evaluate(() => {
    const img = document.querySelector('[data-testid="ref-overlay-img"]');
    const cols = document.querySelectorAll('[data-testid="grid-overlay"] .grid-col-guide').length;
    return {
      src: img?.getAttribute('src') || '',
      blend: img ? getComputedStyle(img).mixBlendMode : '',
      opacity: img ? Number(getComputedStyle(img).opacity) : 0,
      cols,
    };
  });
  results['V-08'] = {
    passed: overlayInfo.src.includes('ref_t') && overlayInfo.blend === 'difference' && Math.abs(overlayInfo.opacity - 0.5) < 0.05 && overlayInfo.cols === 12,
    detail: overlayInfo,
  };
  // Turn overlay & grid back off
  await page.locator('[data-testid="overlay-opacity-slider"]').fill('0');
  await page.locator('[data-testid="overlay-opacity-slider"]').dispatchEvent('input');
  await page.click('[data-testid="overlay-diff-toggle"]');
  await page.click('[data-testid="grid-toggle"]');

  // F-01: Scrubber arbitrary seek to 250ms
  await page.locator('[data-testid="timeline-scrubber"]').fill('250');
  await page.locator('[data-testid="timeline-scrubber"]').dispatchEvent('input');
  const txt250 = (await page.locator('[data-testid="time-readout"]').textContent())?.trim();
  results['F-01'] = { passed: txt250 === 't = 250 ms', detail: { readout: txt250 } };

  // F-02: Keyframe jump buttons
  const jumpOk = [];
  for (const kf of [0, 200, 300, 400, 600]) {
    await page.click(`[data-testid="jump-${kf}"]`);
    const txt = (await page.locator('[data-testid="time-readout"]').textContent())?.trim();
    const isActive = await page.locator(`[data-testid="jump-${kf}"]`).evaluate((el) => el.classList.contains('active'));
    jumpOk.push({ kf, ok: txt === `t = ${kf} ms` && isActive });
  }
  results['F-02'] = { passed: jumpOk.every((j) => j.ok), detail: jumpOk };

  // F-03: Play / Pause / Reset lifecycle
  await page.click('[data-testid="reset-btn"]');
  await page.click('[data-testid="speed-100"]');
  await page.click('[data-testid="play-toggle"]');
  await page.waitForTimeout(220);
  await page.click('[data-testid="play-toggle"]'); // pause
  const afterPlay = await page.evaluate(() => window.__TEMPO_UI__.getState().timeMs);
  await page.waitForTimeout(120);
  const afterPause = await page.evaluate(() => window.__TEMPO_UI__.getState().timeMs);
  await page.click('[data-testid="reset-btn"]');
  const afterReset = await page.evaluate(() => window.__TEMPO_UI__.getState().timeMs);
  results['F-03'] = {
    passed: afterPlay > 80 && Math.abs(afterPause - afterPlay) < 2 && afterReset === 0,
    detail: { afterPlay, afterPause, afterReset },
  };

  // F-04: 0.25x vs 1x slow-motion playback
  await page.click('[data-testid="reset-btn"]');
  await page.click('[data-testid="speed-100"]');
  await page.click('[data-testid="play-toggle"]');
  await page.waitForTimeout(250);
  await page.click('[data-testid="play-toggle"]');
  const dt1x = await page.evaluate(() => window.__TEMPO_UI__.getState().timeMs);

  await page.click('[data-testid="reset-btn"]');
  await page.click('[data-testid="speed-025"]');
  await page.click('[data-testid="play-toggle"]');
  await page.waitForTimeout(250);
  await page.click('[data-testid="play-toggle"]');
  const dt025x = await page.evaluate(() => window.__TEMPO_UI__.getState().timeMs);
  await page.click('[data-testid="speed-100"]');
  const ratio = dt1x > 0 ? Number((dt025x / dt1x).toFixed(3)) : 1;
  results['F-04'] = {
    passed: dt1x > 100 && dt025x > 15 && ratio < 0.55,
    detail: { dt1x, dt025x, ratio },
  };

  // F-05: Interactive Segment click spring transition (click Segment 4 Export -> settles at 460px)
  await page.goto(`${URL}/?t=0&reduced=0`, { waitUntil: 'networkidle' });
  await page.click('[data-testid="seg-btn-3"]');
  await page.waitForTimeout(750);
  const seg4State = await page.evaluate(() => {
    const st = window.__TEMPO_UI__.getState();
    const tr = document.querySelector('[data-testid="seg-track"]').getBoundingClientRect();
    const pr = document.querySelector('[data-testid="seg-pill"]').getBoundingClientRect();
    return { toIdx: st.toIdx, localX: Number((pr.left - tr.left).toFixed(2)), timeMs: st.timeMs };
  });
  results['F-05'] = {
    passed: seg4State.toIdx === 3 && Math.abs(seg4State.localX - 460) <= 3,
    detail: seg4State,
  };

  // F-06: Interactive Shared-Element Expand/Collapse Toggle
  await page.goto(`${URL}/?t=600&reduced=0`, { waitUntil: 'networkidle' });
  const beforeMorphW = await page.locator('[data-testid="morph-surface"]').evaluate((el) => el.getBoundingClientRect().width);
  await page.click('[data-testid="morph-toggle"]');
  await page.waitForTimeout(750);
  const afterMorphW = await page.locator('[data-testid="morph-surface"]').evaluate((el) => el.getBoundingClientRect().width);
  results['F-06'] = {
    passed: beforeMorphW > 590 && afterMorphW < 305,
    detail: { beforeMorphW: Number(beforeMorphW.toFixed(1)), afterMorphW: Number(afterMorphW.toFixed(1)) },
  };

  // F-07: Action badge 3-phase lifecycle + reset click
  await page.goto(`${URL}/?t=0&reduced=0`, { waitUntil: 'networkidle' });
  const b0 = await page.locator('[data-testid="action-badge"]').textContent();
  await page.click('[data-testid="jump-300"]');
  const b300 = await page.locator('[data-testid="action-badge"]').textContent();
  await page.click('[data-testid="jump-600"]');
  const b600 = await page.locator('[data-testid="action-badge"]').textContent();
  await page.click('[data-testid="action-badge"]');
  const bReset = await page.locator('[data-testid="action-badge"]').textContent();
  results['F-07'] = {
    passed: b0?.includes('Deploy Spec') && b300?.includes('Validating') && b600?.includes('Verified') && bReset?.includes('Deploy Spec'),
    detail: { b0, b300, b600, bReset },
  };

  // F-08: Reduced motion toggle eliminates overshoot & snaps cleanly
  await page.goto(`${URL}/?t=200&reduced=0`, { waitUntil: 'networkidle' });
  await page.click('[data-testid="reduced-motion-toggle"]');
  const rmCheck = await page.evaluate(() => {
    const btn = document.querySelector('[data-testid="reduced-motion-toggle"]');
    const pill = document.querySelector('[data-testid="seg-pill"]');
    return {
      ariaPressed: btn.getAttribute('aria-pressed'),
      overshoot: Number(pill.getAttribute('data-overshoot-px')),
      pillX: Number(pill.getAttribute('data-pill-x')),
    };
  });
  results['F-08'] = {
    passed: rmCheck.ariaPressed === 'true' && rmCheck.overshoot === 0 && rmCheck.pillX === 308,
    detail: rmCheck,
  };

  // Q-01: Analytical spring pill x accuracy <= 2px across all 5 keyframes
  await page.goto(`${URL}/?t=0&reduced=0`, { waitUntil: 'networkidle' });
  const pillDeltas = {};
  for (const t of [0, 200, 300, 400, 600]) {
    await page.click(`[data-testid="jump-${t}"]`);
    const measuredX = await page.evaluate(() => {
      const tr = document.querySelector('[data-testid="seg-track"]').getBoundingClientRect();
      const pr = document.querySelector('[data-testid="seg-pill"]').getBoundingClientRect();
      // account for 1px border on seg-track
      return Number((pr.left - tr.left - 1).toFixed(2));
    });
    const expectedX = spec.curves.segmented_pill.keyframes[`t_${t}ms`].pill_x_local;
    pillDeltas[`t_${t}ms`] = { measured: measuredX, expected: expectedX, absErr: Number(Math.abs(measuredX - expectedX).toFixed(2)) };
  }
  results['Q-01'] = {
    passed: Object.values(pillDeltas).every((d) => d.absErr <= 2.0),
    detail: pillDeltas,
  };

  // Q-02: Quantified spring overshoot at t=200ms vs Reduced Motion
  const normalX200 = pillDeltas.t_200ms.measured;
  const normalOvershoot = Number((normalX200 - 308).toFixed(2));
  await page.goto(`${URL}/?t=200&reduced=1`, { waitUntil: 'networkidle' });
  const reducedX200 = await page.evaluate(() => {
    const tr = document.querySelector('[data-testid="seg-track"]').getBoundingClientRect();
    const pr = document.querySelector('[data-testid="seg-pill"]').getBoundingClientRect();
    return Number((pr.left - tr.left - 1).toFixed(2));
  });
  results['Q-02'] = {
    passed: normalOvershoot >= 18 && Math.abs(reducedX200 - 308) <= 1.0,
    detail: { normalX200, normalOvershoot, reducedX200 },
  };

  // Q-03: Stagger 6-tile bezier accuracy at t=200ms and t=300ms
  await page.goto(`${URL}/?t=0&reduced=0`, { waitUntil: 'networkidle' });
  let maxTileOpErr = 0;
  let maxTileYErr = 0;
  for (const t of [200, 300]) {
    await page.click(`[data-testid="jump-${t}"]`);
    const measured = await page.evaluate(() =>
      Array.from({ length: 6 }, (_, i) => {
        const el = document.querySelector(`[data-testid="stagger-tile-${i}"]`);
        return {
          opacity: Number(getComputedStyle(el).opacity),
          translateY: Number(el.getAttribute('data-translate-y')),
        };
      }),
    );
    const expected = spec.curves.stagger_deck.keyframes[`t_${t}ms`];
    for (let i = 0; i < 6; i++) {
      maxTileOpErr = Math.max(maxTileOpErr, Math.abs(measured[i].opacity - expected[i].opacity));
      maxTileYErr = Math.max(maxTileYErr, Math.abs(measured[i].translateY - expected[i].translate_y_px));
    }
  }
  results['Q-03'] = {
    passed: maxTileOpErr <= 0.03 && maxTileYErr <= 2.0,
    detail: { maxTileOpErr: Number(maxTileOpErr.toFixed(4)), maxTileYErr: Number(maxTileYErr.toFixed(2)) },
  };

  // Q-04: Shared-element morph bounding box <= 2px at t=0, 300, 600
  const morphErrors = {};
  for (const t of [0, 300, 600]) {
    await page.click(`[data-testid="jump-${t}"]`);
    const box = await page.evaluate(() => {
      const stage = document.querySelector('[data-testid="morph-stage"]').getBoundingClientRect();
      const surf = document.querySelector('[data-testid="morph-surface"]').getBoundingClientRect();
      return {
        left: Number((surf.left - stage.left - 1).toFixed(2)),
        top: Number((surf.top - stage.top - 1).toFixed(2)),
        width: Number(surf.width.toFixed(2)),
        height: Number(surf.height.toFixed(2)),
      };
    });
    const exp = spec.curves.shared_morph_sheet.keyframes[`t_${t}ms`];
    const maxErr = Math.max(
      Math.abs(box.left - exp.left),
      Math.abs(box.top - exp.top),
      Math.abs(box.width - exp.width),
      Math.abs(box.height - exp.height),
    );
    morphErrors[`t_${t}ms`] = { measured: box, expected: { left: exp.left, top: exp.top, width: exp.width, height: exp.height }, maxErr: Number(maxErr.toFixed(2)) };
  }
  results['Q-04'] = {
    passed: Object.values(morphErrors).every((e) => e.maxErr <= 2.0),
    detail: morphErrors,
  };

  // Q-05: Action badge width <= 2px at t=0, 300, 600
  const badgeWidths = {};
  for (const t of [0, 300, 600]) {
    await page.click(`[data-testid="jump-${t}"]`);
    const w = await page.locator('[data-testid="action-badge"]').evaluate((el) => Number(el.getBoundingClientRect().width.toFixed(2)));
    const exp = spec.curves.action_progress_badge.keyframes[`t_${t}ms`].width;
    badgeWidths[`t_${t}ms`] = { measured: w, expected: exp, absErr: Number(Math.abs(w - exp).toFixed(2)) };
  }
  results['Q-05'] = {
    passed: Object.values(badgeWidths).every((b) => b.absErr <= 2.0),
    detail: badgeWidths,
  };

  // Q-06: 6 primary layout regions within <= 2px
  const layoutCheck = {};
  for (const [tid, exp] of Object.entries(spec.layout_boxes)) {
    const rect = await page.locator(`[data-testid="${tid}"]`).evaluate((el) => {
      const r = el.getBoundingClientRect();
      return { x: Number(r.x.toFixed(2)), y: Number(r.y.toFixed(2)), w: Number(r.width.toFixed(2)), h: Number(r.height.toFixed(2)) };
    });
    const maxErr = Math.max(
      Math.abs(rect.x - exp.x),
      Math.abs(rect.y - exp.y),
      Math.abs(rect.w - exp.w),
      Math.abs(rect.h - exp.h),
    );
    layoutCheck[tid] = { maxErr: Number(maxErr.toFixed(2)), ok: maxErr <= 2.0 };
  }
  results['Q-06'] = {
    passed: Object.values(layoutCheck).every((l) => l.ok),
    detail: layoutCheck,
  };

  // Q-07: Zero overflow & zero runtime errors
  const overflow = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    scrollHeight: document.documentElement.scrollHeight,
  }));
  results['Q-07'] = {
    passed: overflow.scrollWidth <= 1440 && overflow.scrollHeight <= 900 && consoleErrors.length === 0 && pageErrors.length === 0,
    detail: { ...overflow, consoleErrors: consoleErrors.length, pageErrors: pageErrors.length },
  };

  // Q-08: Zero external requests & zero HTTP >= 400
  results['Q-08'] = {
    passed: externalReqs.length === 0 && httpErrors.length === 0,
    detail: { externalRequests: externalReqs.length, httpErrors: httpErrors.length },
  };

  const criteriaOut = rubric.criteria.map((c) => ({
    id: c.id,
    category: c.category,
    title: c.title,
    verdict: results[c.id]?.passed ? 'PASS' : 'FAIL',
    detail: results[c.id]?.detail ?? null,
  }));

  const passedCount = criteriaOut.filter((c) => c.verdict === 'PASS').length;
  const report = {
    check: 'eval_rubric',
    task_id: rubric.task_id,
    problem_id: rubric.problem_id,
    topic_slug: rubric.topic_slug,
    evaluated_at: new Date().toISOString(),
    total: criteriaOut.length,
    passed: passedCount,
    failed: criteriaOut.length - passedCount,
    status: passedCount === criteriaOut.length ? 'PASS' : 'FAIL',
    criteria: criteriaOut,
  };

  fs.writeFileSync(path.join(ROOT, 'verification_report.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
  console.log(JSON.stringify({
    check: 'eval_rubric',
    status: report.status,
    passed: `${passedCount}/${criteriaOut.length}`,
    pixelmatch_pct: pmScores,
    pill_t200_overshoot_px: normalOvershoot,
    reduced_motion_t200_x: reducedX200,
    failed_ids: criteriaOut.filter((c) => c.verdict !== 'PASS').map((c) => ({ id: c.id, detail: c.detail })),
  }, null, 2));

  if (report.status !== 'PASS') process.exit(1);
} finally {
  if (browser) await browser.close();
  server.kill();
}
