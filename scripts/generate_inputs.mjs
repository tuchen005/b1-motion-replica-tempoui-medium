import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { launchChromium } from './_browser.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const INPUTS_DIR = path.join(ROOT, 'inputs');
const SOLUTION_DIR = path.join(ROOT, 'solution');
const PUBLIC_DIR = path.join(SOLUTION_DIR, 'public');

fs.mkdirSync(INPUTS_DIR, { recursive: true });
fs.mkdirSync(PUBLIC_DIR, { recursive: true });

// Pure analytical motion formulas matching solution/src/motion/physics.ts
function clamp(v, lo, hi) {
  return Math.min(hi, Math.max(lo, v));
}
function lerp(a, b, t) {
  return a + (b - a) * t;
}
function evalSpring(tMs, { stiffness: k, damping: c, mass: m }) {
  if (tMs <= 0) return { position: 0, velocity: 0 };
  const t = tMs / 1000;
  const wn = Math.sqrt(k / m);
  const zeta = c / (2 * Math.sqrt(k * m));
  const s = Math.sqrt(1 - zeta * zeta);
  const wd = wn * s;
  const decay = Math.exp(-zeta * wn * t);
  const position = 1 - decay * (Math.cos(wd * t) + (zeta / s) * Math.sin(wd * t));
  const velocity = decay * (wn / s) * Math.sin(wd * t);
  return { position, velocity };
}
function cubicCoord(p1, p2, s) {
  const inv = 1 - s;
  return 3 * inv * inv * s * p1 + 3 * inv * s * s * p2 + s * s * s;
}
function cubicDeriv(p1, p2, s) {
  const inv = 1 - s;
  return 3 * inv * inv * p1 + 6 * inv * s * (p2 - p1) + 3 * s * s * (1 - p2);
}
function evalCubicBezier(x1, y1, x2, y2, uRaw) {
  const u = clamp(uRaw, 0, 1);
  if (u <= 0) return 0;
  if (u >= 1) return 1;
  let lo = 0, hi = 1, s = u;
  for (let i = 0; i < 10; i++) {
    const x = cubicCoord(x1, x2, s) - u;
    if (Math.abs(x) < 1e-7) break;
    if (x < 0) lo = s; else hi = s;
    const dx = cubicDeriv(x1, x2, s);
    if (Math.abs(dx) > 1e-6) {
      const next = s - x / dx;
      s = next > lo && next < hi ? next : 0.5 * (lo + hi);
    } else {
      s = 0.5 * (lo + hi);
    }
  }
  return cubicCoord(y1, y2, s);
}

const SEG_SPRING = { stiffness: 280, damping: 20, mass: 1.0 };
const MORPH_SPRING = { stiffness: 240, damping: 26, mass: 1.0 };
const STAGGER_BEZ = [0.22, 1.0, 0.36, 1.0];
const BADGE_BEZ = [0.4, 0.0, 0.2, 1.0];

function pillAt(tMs) {
  const startX = 4;
  const targetX = 308;
  const delta = targetX - startX;
  const sample = evalSpring(tMs, SEG_SPRING);
  const x = Number((startX + delta * sample.position).toFixed(2));
  const overshootPx = Number(Math.max(0, (sample.position - 1) * delta).toFixed(2));
  return {
    t_ms: tMs,
    progress: Number(sample.position.toFixed(4)),
    pill_x_local: x,
    overshoot_px: overshootPx,
    velocity_px_s: Number((sample.velocity * delta).toFixed(1)),
  };
}

function staggerAt(tMs) {
  return Array.from({ length: 6 }, (_, i) => {
    const delayMs = i * 45;
    const eased = evalCubicBezier(...STAGGER_BEZ, (tMs - delayMs) / 320);
    return {
      index: i,
      delay_ms: delayMs,
      eased: Number(eased.toFixed(4)),
      translate_y_px: Number((28 * (1 - eased)).toFixed(2)),
      scale: Number((0.94 + 0.06 * eased).toFixed(4)),
      opacity: Number(eased.toFixed(4)),
    };
  });
}

function morphAt(tMs) {
  const p = evalSpring(tMs, MORPH_SPRING).position;
  return {
    t_ms: tMs,
    progress: Number(p.toFixed(4)),
    left: Number(lerp(16, 12, p).toFixed(2)),
    top: Number(lerp(64, 8, p).toFixed(2)),
    width: Number(lerp(288, 606, p).toFixed(2)),
    height: Number(lerp(136, 252, p).toFixed(2)),
    radius: Number(clamp(lerp(16, 20, p), 12, 24).toFixed(2)),
    detail_opacity: Number(clamp((p - 0.35) / 0.45, 0, 1).toFixed(4)),
  };
}

function badgeAt(tMs) {
  if (tMs <= 180) {
    const f = evalCubicBezier(...BADGE_BEZ, tMs / 180);
    return {
      t_ms: tMs,
      phase: tMs < 90 ? 'idle' : 'validating',
      width: Number(lerp(172, 248, f).toFixed(2)),
      ring_progress: 0,
      check_progress: 0,
    };
  }
  if (tMs <= 440) {
    const f = evalCubicBezier(...BADGE_BEZ, (tMs - 180) / 260);
    return {
      t_ms: tMs,
      phase: 'validating',
      width: 248,
      ring_progress: Number(f.toFixed(4)),
      check_progress: 0,
    };
  }
  const f = evalCubicBezier(...BADGE_BEZ, (tMs - 440) / 160);
  return {
    t_ms: tMs,
    phase: 'verified',
    width: Number(lerp(248, 200, f).toFixed(2)),
    ring_progress: 1,
    check_progress: Number(f.toFixed(4)),
  };
}

const KEYFRAMES = [0, 200, 300, 400, 600];

const motionCurvesSpec = {
  spec_version: '1.0.0',
  project: 'TempoUI Deck',
  problem_id: 14366,
  topic_slug: 'tempoui-motion-replica-medium-05354',
  viewport: { width: 1440, height: 900 },
  duration_ms: 600,
  tokens: {
    colors: {
      canvas_bg: '#F7F8FA',
      surface_bg: '#FFFFFF',
      border_default: '#E2E8F0',
      ink_primary: '#0F172A',
      ink_secondary: '#475569',
      accent_cobalt: '#2563EB',
      accent_amber: '#D97706',
      accent_emerald: '#059669',
    },
    fonts: {
      sans: 'Inter',
      mono: 'IBM Plex Mono',
    },
  },
  layout_boxes: {
    masthead: { x: 0, y: 0, w: 1440, h: 64 },
    'timeline-bar': { x: 32, y: 76, w: 1376, h: 60 },
    'scene-segmented': { x: 32, y: 152, w: 678, h: 350 },
    'scene-stagger': { x: 730, y: 152, w: 678, h: 350 },
    'scene-morph': { x: 32, y: 522, w: 678, h: 350 },
    'scene-badge': { x: 730, y: 522, w: 678, h: 350 },
  },
  curves: {
    segmented_pill: {
      type: 'damped_spring',
      ...SEG_SPRING,
      start_x_local: 4,
      target_x_local: 308,
      keyframes: Object.fromEntries(KEYFRAMES.map((t) => [`t_${t}ms`, pillAt(t)])),
    },
    stagger_deck: {
      type: 'cubic_bezier',
      control_points: STAGGER_BEZ,
      tile_count: 6,
      delay_per_tile_ms: 45,
      tile_duration_ms: 320,
      start_translate_y_px: 28,
      start_scale: 0.94,
      keyframes: Object.fromEntries(KEYFRAMES.map((t) => [`t_${t}ms`, staggerAt(t)])),
    },
    shared_morph_sheet: {
      type: 'damped_spring',
      ...MORPH_SPRING,
      collapsed: { left: 16, top: 64, width: 288, height: 136, radius: 16 },
      expanded: { left: 12, top: 8, width: 606, height: 252, radius: 20 },
      keyframes: Object.fromEntries(KEYFRAMES.map((t) => [`t_${t}ms`, morphAt(t)])),
    },
    action_progress_badge: {
      type: 'cubic_bezier',
      control_points: BADGE_BEZ,
      phases: [
        { name: 'idle', range_ms: [0, 180], width_px: [172, 248], color: ['#0F172A', '#2563EB'] },
        { name: 'validating', range_ms: [180, 440], width_px: [248, 248], color: ['#2563EB', '#2563EB'] },
        { name: 'verified', range_ms: [440, 600], width_px: [248, 200], color: ['#2563EB', '#059669'] },
      ],
      keyframes: Object.fromEntries(KEYFRAMES.map((t) => [`t_${t}ms`, badgeAt(t)])),
    },
  },
};

fs.writeFileSync(
  path.join(INPUTS_DIR, 'motion_curves.json'),
  JSON.stringify(motionCurvesSpec, null, 2) + '\n',
  'utf8',
);

// Build 10-layer structured SVG artboard (inputs/keyframes_10layers.svg)
const springPts = [];
for (let t = 0; t <= 600; t += 10) {
  const p = evalSpring(t, SEG_SPRING).position;
  const px = 84 + (t / 600) * 560;
  const py = 468 - (p / 1.2) * 84;
  springPts.push(`${px.toFixed(1)},${py.toFixed(1)}`);
}

const svgContent = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="900" viewBox="0 0 1440 900">
  <title>TempoUI Deck — 10-Layer Motion Keyframe Reference Artboard</title>
  <g id="layer-01-canvas-backdrop">
    <rect x="0" y="0" width="1440" height="900" fill="#F7F8FA" />
  </g>
  <g id="layer-02-12col-guides" opacity="0.22">
    ${Array.from({ length: 12 }, (_, i) => `<rect x="${32 + i * 116.33}" y="0" width="96.33" height="900" fill="#2563EB" opacity="0.08" />`).join('\n    ')}
  </g>
  <g id="layer-03-masthead-shell">
    <rect x="0" y="0" width="1440" height="64" fill="#FFFFFF" stroke="#E2E8F0" />
    <rect x="32" y="16" width="32" height="32" rx="8" fill="#0F172A" />
    <text x="76" y="38" font-family="Inter, sans-serif" font-size="16" font-weight="700" fill="#0F172A">TempoUI Deck</text>
    <text x="206" y="37" font-family="IBM Plex Mono, monospace" font-size="11" fill="#2563EB">B1 Motion Spec · #05354</text>
  </g>
  <g id="layer-04-timeline-scrubber">
    <rect x="32" y="76" width="1376" height="60" rx="12" fill="#FFFFFF" stroke="#E2E8F0" />
    <rect x="50" y="89" width="82" height="34" rx="8" fill="#2563EB" />
    <line x1="290" y1="106" x2="960" y2="106" stroke="#CBD5E1" stroke-width="6" stroke-linecap="round" />
    <circle cx="625" cy="106" r="8" fill="#2563EB" />
    <text x="1290" y="111" font-family="IBM Plex Mono, monospace" font-size="12" fill="#0F172A">t = 0..600 ms</text>
  </g>
  <g id="layer-05-scene-containers">
    <rect x="32" y="152" width="678" height="350" rx="14" fill="#FFFFFF" stroke="#E2E8F0" />
    <rect x="730" y="152" width="678" height="350" rx="14" fill="#FFFFFF" stroke="#E2E8F0" />
    <rect x="32" y="522" width="678" height="350" rx="14" fill="#FFFFFF" stroke="#E2E8F0" />
    <rect x="730" y="522" width="678" height="350" rx="14" fill="#FFFFFF" stroke="#E2E8F0" />
  </g>
  <g id="layer-06-spring-segmented-keyframes">
    <rect x="56" y="206" width="616" height="52" rx="12" fill="#F1F5F9" stroke="#E2E8F0" />
    <rect x="60" y="210" width="152" height="44" rx="9" fill="none" stroke="#94A3B8" stroke-dasharray="4 3" />
    <rect x="387.4" y="210" width="152" height="44" rx="9" fill="#D97706" opacity="0.22" stroke="#D97706" stroke-dasharray="3 2" />
    <rect x="364" y="210" width="152" height="44" rx="9" fill="#2563EB" />
    <polyline points="${springPts.join(' ')}" fill="none" stroke="#2563EB" stroke-width="2.2" />
    <line x1="84" y1="398" x2="644" y2="398" stroke="#94A3B8" stroke-dasharray="4 4" />
  </g>
  <g id="layer-07-stagger-deck-keyframes">
    ${Array.from({ length: 6 }, (_, i) => {
      const col = i % 3;
      const row = Math.floor(i / 3);
      const x = 754 + col * 214;
      const y = 208 + row * 136;
      const dy = (5 - i) * 4;
      return `<rect x="${x}" y="${y}" width="202" height="124" rx="10" fill="none" stroke="#CBD5E1" stroke-dasharray="4 3" />
    <rect x="${x}" y="${y + dy}" width="202" height="124" rx="10" fill="#FFFFFF" stroke="#2563EB" opacity="${(0.35 + i * 0.12).toFixed(2)}" />`;
    }).join('\n    ')}
  </g>
  <g id="layer-08-shared-morph-keyframes">
    <rect x="56" y="578" width="630" height="268" rx="10" fill="#FAFBFD" stroke="#E2E8F0" />
    <rect x="72" y="642" width="288" height="136" rx="16" fill="none" stroke="#94A3B8" stroke-dasharray="5 4" />
    <rect x="68" y="586" width="606" height="252" rx="20" fill="#FFFFFF" stroke="#2563EB" stroke-width="1.5" />
  </g>
  <g id="layer-09-progress-badge-keyframes">
    <rect x="754" y="578" width="630" height="268" rx="10" fill="#FAFBFD" stroke="#E2E8F0" />
    <rect x="983" y="622" width="172" height="52" rx="26" fill="#0F172A" opacity="0.28" />
    <rect x="945" y="684" width="248" height="52" rx="26" fill="#2563EB" opacity="0.55" />
    <rect x="969" y="746" width="200" height="52" rx="26" fill="#059669" />
  </g>
  <g id="layer-10-motion-annotations">
    <text x="56" y="190" font-family="IBM Plex Mono, monospace" font-size="11" fill="#475569">01 Spring k=280 c=20 (overshoot +23.4px @ 200ms)</text>
    <text x="754" y="190" font-family="IBM Plex Mono, monospace" font-size="11" fill="#475569">02 Stagger 45ms x 6 · cubic-bezier(0.22,1,0.36,1)</text>
    <text x="56" y="560" font-family="IBM Plex Mono, monospace" font-size="11" fill="#475569">03 Shared Morph 288x136 -&gt; 606x252 (k=240 c=26)</text>
    <text x="754" y="560" font-family="IBM Plex Mono, monospace" font-size="11" fill="#475569">04 Badge 172px -&gt; 248px -&gt; 200px (#0F172A-&gt;#2563EB-&gt;#059669)</text>
  </g>
</svg>
`;
fs.writeFileSync(path.join(INPUTS_DIR, 'keyframes_10layers.svg'), svgContent, 'utf8');

// Capture deterministic reference PNGs at t=0, t=300, t=600 from built dist
const PORT = 4179;
const URL = `http://127.0.0.1:${PORT}`;
const viteBin = path.join(SOLUTION_DIR, 'node_modules', 'vite', 'bin', 'vite.js');
const server = spawn(process.execPath, [viteBin, 'preview', '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'], {
  cwd: SOLUTION_DIR,
  stdio: ['ignore', 'pipe', 'pipe'],
});

async function waitForServer(url, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`Preview server failed at ${url}`);
}

let browser;
try {
  await waitForServer(URL);
  browser = await launchChromium();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();

  for (const t of [0, 300, 600]) {
    await page.goto(`${URL}/?t=${t}&reduced=0`, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(80);
    const outPath = path.join(INPUTS_DIR, `ref_t${t}.png`);
    await page.screenshot({ path: outPath, fullPage: false });
    fs.copyFileSync(outPath, path.join(PUBLIC_DIR, `ref_t${t}.png`));
    console.log(`Captured ${outPath} (${fs.statSync(outPath).size} bytes)`);
  }
  console.log('Generated inputs/motion_curves.json, inputs/keyframes_10layers.svg, and 3 reference PNGs.');
} finally {
  if (browser) await browser.close();
  server.kill();
}
