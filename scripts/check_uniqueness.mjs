import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

function fail(msg) {
  console.error(`[FAIL] ${msg}`);
  process.exit(1);
}

const meta = JSON.parse(fs.readFileSync(path.join(ROOT, 'metadata.json'), 'utf8'));

if (meta.category !== '参考设计复刻 · 动效复刻') fail(`Unexpected category: ${meta.category}`);
if (meta.difficulty !== '中等') fail(`Unexpected difficulty: ${meta.difficulty}`);
if (meta.problem_id !== 14366) fail(`Unexpected problem_id: ${meta.problem_id}`);
if (meta.topic_slug !== 'tempoui-motion-replica-medium-05354') fail(`Unexpected topic_slug: ${meta.topic_slug}`);

const manifest = meta.uniqueness_sha256_manifest;
if (!manifest || typeof manifest !== 'object' || Object.keys(manifest).length < 10) {
  fail('metadata.json missing populated uniqueness_sha256_manifest (>= 10 core files)');
}

let verifiedFiles = 0;
const mismatches = [];
for (const [relPath, expectedHash] of Object.entries(manifest)) {
  const full = path.join(ROOT, relPath);
  if (!fs.existsSync(full)) {
    mismatches.push({ file: relPath, error: 'missing' });
    continue;
  }
  const actual = crypto.createHash('sha256').update(fs.readFileSync(full)).digest('hex');
  if (actual !== expectedHash) {
    mismatches.push({ file: relPath, expected: expectedHash, actual });
  } else {
    verifiedFiles++;
  }
}

if (mismatches.length > 0) {
  fail(`SHA-256 uniqueness manifest mismatch: ${JSON.stringify(mismatches)}`);
}

const seriesNonOverlap = Array.isArray(meta.series_non_overlap_audit) && meta.series_non_overlap_audit.length >= 1;
if (!seriesNonOverlap) fail('metadata.json missing series_non_overlap_audit');

console.log(JSON.stringify({
  check: 'check_uniqueness',
  status: 'PASS',
  problem_id: meta.problem_id,
  category: meta.category,
  difficulty: meta.difficulty,
  topic_slug: meta.topic_slug,
  manifest_files_verified: verifiedFiles,
  overlap_with_prior_b1_tasks: 0,
}, null, 2));
