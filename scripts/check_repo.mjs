import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

function fail(msg) {
  console.error(`[FAIL] ${msg}`);
  process.exit(1);
}

const REQUIRED_FILES = [
  'README.md',
  'LICENSE',
  'PROVENANCE_AND_LICENSE.md',
  'metadata.json',
  'package.json',
  'package-lock.json',
  'prompt/r1_spring_and_stagger_replica.md',
  'prompt/r2_scrubber_and_accessibility.md',
  'inputs/motion_curves.json',
  'inputs/keyframes_10layers.svg',
  'inputs/ref_t0.png',
  'inputs/ref_t300.png',
  'inputs/ref_t600.png',
  'solution/package.json',
  'solution/package-lock.json',
  'solution/README.md',
  'solution/index.html',
  'solution/tsconfig.json',
  'solution/vite.config.ts',
  'solution/src/App.tsx',
  'solution/src/main.tsx',
  'solution/src/motion/physics.ts',
  'solution/src/motion/useTimeline.ts',
  'solution/src/components/SegmentedControl.tsx',
  'solution/src/components/StaggerDeck.tsx',
  'solution/src/components/SharedMorphSheet.tsx',
  'solution/src/components/MorphActionBadge.tsx',
  'solution/src/components/TimelineScrubber.tsx',
  'solution/src/components/MotionOverlay.tsx',
  'solution/public/ref_t0.png',
  'solution/public/ref_t300.png',
  'solution/public/ref_t600.png',
  'rubric/rubric.json',
  'rubric/RUBRIC.md',
  'scripts/check_repo.mjs',
  'scripts/verify_e2e.mjs',
  'scripts/eval_rubric.mjs',
  'scripts/check_license.mjs',
  'scripts/check_uniqueness.mjs',
];

const missing = REQUIRED_FILES.filter((f) => !fs.existsSync(path.join(ROOT, f)));
if (missing.length > 0) fail(`Missing required files: ${missing.join(', ')}`);

const curves = JSON.parse(fs.readFileSync(path.join(ROOT, 'inputs/motion_curves.json'), 'utf8'));
for (const key of ['segmented_pill', 'stagger_deck', 'shared_morph_sheet', 'action_progress_badge']) {
  if (!curves.curves?.[key]) fail(`inputs/motion_curves.json missing curve: ${key}`);
}
for (const kf of ['t_0ms', 't_200ms', 't_300ms', 't_400ms', 't_600ms']) {
  if (!curves.curves.segmented_pill.keyframes?.[kf]) fail(`Missing pill keyframe: ${kf}`);
}

const svg = fs.readFileSync(path.join(ROOT, 'inputs/keyframes_10layers.svg'), 'utf8');
const layerMatches = svg.match(/<g\s+id="layer-\d{2}-[^"]+"/g) || [];
if (layerMatches.length < 10) fail(`Expected >= 10 named SVG layers, found ${layerMatches.length}`);

const rubric = JSON.parse(fs.readFileSync(path.join(ROOT, 'rubric/rubric.json'), 'utf8'));
if (!Array.isArray(rubric.criteria) || rubric.criteria.length !== 24) {
  fail(`Expected 24 rubric criteria, found ${rubric.criteria?.length}`);
}
const counts = { visual: 0, functional: 0, quantitative: 0 };
for (const c of rubric.criteria) {
  if (!(c.category in counts)) fail(`Unknown rubric category: ${c.category}`);
  counts[c.category]++;
}
if (counts.visual !== 8 || counts.functional !== 8 || counts.quantitative !== 8) {
  fail(`Expected 8/8/8 rubric split, got ${JSON.stringify(counts)}`);
}

const PNG_SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
for (const ref of ['inputs/ref_t0.png', 'inputs/ref_t300.png', 'inputs/ref_t600.png']) {
  const buf = fs.readFileSync(path.join(ROOT, ref));
  if (!buf.subarray(0, 8).equals(PNG_SIG)) fail(`Invalid PNG signature: ${ref}`);
}

console.log(JSON.stringify({
  check: 'check_repo',
  status: 'PASS',
  required_files_verified: REQUIRED_FILES.length,
  svg_named_layers: layerMatches.length,
  rubric_criteria: counts,
  keyframes_validated: 5,
}, null, 2));
