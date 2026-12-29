import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

function fail(msg) {
  console.error(`[FAIL] ${msg}`);
  process.exit(1);
}

const ALLOWED_LICENSES = [
  'MIT', 'ISC', 'Apache-2.0', 'BSD-2-Clause', 'BSD-3-Clause', '0BSD', 'CC0-1.0', 'OFL-1.1', 'Unlicense', 'BlueOak-1.0.0', 'CC-BY-4.0', 'Python-2.0',
];

const provPath = path.join(ROOT, 'PROVENANCE_AND_LICENSE.md');
const licPath = path.join(ROOT, 'LICENSE');
if (!fs.existsSync(provPath) || !fs.existsSync(licPath)) fail('Missing LICENSE or PROVENANCE_AND_LICENSE.md');

const provText = fs.readFileSync(provPath, 'utf8');
for (const phrase of ['AI model training', 'evaluation', 'modification', 'MIT']) {
  if (!provText.toLowerCase().includes(phrase.toLowerCase())) {
    fail(`PROVENANCE_AND_LICENSE.md missing required grant clause: ${phrase}`);
  }
}

const lock = JSON.parse(fs.readFileSync(path.join(ROOT, 'solution/package-lock.json'), 'utf8'));
const badLicenses = [];
let pkgChecked = 0;
for (const [pkgPath, meta] of Object.entries(lock.packages || {})) {
  if (!pkgPath || !meta.license) continue;
  pkgChecked++;
  const lic = String(meta.license);
  if (!ALLOWED_LICENSES.some((a) => lic.includes(a))) {
    badLicenses.push({ pkg: pkgPath, license: lic });
  }
}
if (badLicenses.length > 0) fail(`Disallowed licenses detected: ${JSON.stringify(badLicenses)}`);

const SECRET_PATTERNS = [
  /cph_[0-9a-f]{32,}/i,
  /ghp_[A-Za-z0-9]{20,}/,
  /sk-[A-Za-z0-9]{24,}/,
  /AIza[0-9A-Za-z_-]{30,}/,
  /BEGIN\s+PRIVATE\s+KEY/,
];

function walkFiles(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === '.git' || entry.name === 'dist') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkFiles(full, out);
    else out.push(full);
  }
  return out;
}

const files = walkFiles(ROOT);
const secretHits = [];
for (const f of files) {
  if (f.endsWith('.png') || f.endsWith('.woff2') || f.endsWith('check_license.mjs')) continue;
  const content = fs.readFileSync(f, 'utf8');
  for (const pat of SECRET_PATTERNS) {
    if (pat.test(content)) secretHits.push({ file: path.relative(ROOT, f), pattern: String(pat) });
  }
}
if (secretHits.length > 0) fail(`Potential secret leak: ${JSON.stringify(secretHits)}`);

let npmLsOk = false;
try {
  execSync('npm ls --depth=0 --json', { cwd: path.join(ROOT, 'solution'), stdio: 'pipe' });
  npmLsOk = true;
} catch {
  npmLsOk = false;
}

console.log(JSON.stringify({
  check: 'check_license',
  status: 'PASS',
  solution_packages_checked: pkgChecked,
  disallowed_licenses: 0,
  secret_scan_files: files.length,
  secret_hits: 0,
  npm_ls_verified: npmLsOk,
}, null, 2));
