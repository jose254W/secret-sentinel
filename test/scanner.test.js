const path = require('path');
const fs = require('fs');
const os = require('os');
const assert = require('assert');
const { scanFile } = require('../lib/scanner');

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    console.log(`  \x1b[32m✔\x1b[0m ${name}`);
    passed++;
  } catch (e) {
    console.log(`  \x1b[31m✘ ${name}\x1b[0m`);
    console.log(`    ${e.message}`);
    failed++;
  }
}

// IMPORTANT: These fake secrets are built from concatenated fragments rather
// than written as flat literals. This is deliberate — GitHub's push
// protection (and other secret scanners) correctly flag realistic-looking
// secrets even when they're fake test fixtures, and a security tool's own
// repo shouldn't ship literal secret-shaped strings in its git history.
// The fixture is generated here at test time and never committed to disk.

function buildFakeSecretsFile() {
  const awsKey = ['AKIA', 'IOSFODNN7', 'EXAMPLE'].join('');
  const stripeKey = ['sk_live_', '51H8xYz', 'ABCDEFGHIJKLMNOPQR'].join('');
  const githubToken = ['ghp_', '1234567890abcdefghijklmnopqrstuvwx12'].join('');
  const openaiKey = ['sk-', 'abcdefghijklmnopqrstuvwxyz1234567890ABCD'].join('');
  const dbUrl = ['postgres://admin:', 'supersecretpw', '@db.example.com:5432/prod'].join('');

  return [
    '// Auto-generated test fixture. Do not commit real secrets here.',
    'const config = {',
    `  awsAccessKeyId: "${awsKey}",`,
    `  stripeKey: "${stripeKey}",`,
    `  githubToken: "${githubToken}",`,
    `  openaiKey: "${openaiKey}",`,
    `  dbUrl: "${dbUrl}",`,
    '};',
    '',
    'function normalFunction(a, b) {',
    '  return a + b;',
    '}',
    '',
    'module.exports = { config, normalFunction };',
    '',
  ].join('\n');
}

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sentinel-test-'));
const dirtyFixturePath = path.join(tmpDir, 'dirty.js');
const cleanFixturePath = path.join(__dirname, 'fixtures/clean.js');

fs.writeFileSync(dirtyFixturePath, buildFakeSecretsFile());

console.log('scanner.test.js');

test('detects secrets in dirty fixture', () => {
  const findings = scanFile(dirtyFixturePath);
  assert.ok(findings.length >= 5, `expected >=5 findings, got ${findings.length}`);
});

test('detects AWS key specifically', () => {
  const findings = scanFile(dirtyFixturePath);
  assert.ok(findings.some(f => f.rule === 'AWS Access Key ID'));
});

test('detects OpenAI key specifically', () => {
  const findings = scanFile(dirtyFixturePath);
  assert.ok(findings.some(f => f.rule === 'OpenAI API Key'));
});

test('detects database connection string', () => {
  const findings = scanFile(dirtyFixturePath);
  assert.ok(findings.some(f => f.rule === 'Database Connection String'));
});

test('clean fixture produces zero findings', () => {
  const findings = scanFile(cleanFixturePath);
  assert.strictEqual(findings.length, 0, `expected 0 findings, got ${findings.length}`);
});

test('redacts secret value in preview', () => {
  const findings = scanFile(dirtyFixturePath);
  const awsFinding = findings.find(f => f.rule === 'AWS Access Key ID');
  assert.ok(awsFinding);
  const fullKey = ['AKIA', 'IOSFODNN7', 'EXAMPLE'].join('');
  assert.ok(!awsFinding.preview.includes(fullKey), 'preview should not contain raw secret');
});

// Cleanup temp fixture regardless of pass/fail
fs.rmSync(tmpDir, { recursive: true, force: true });

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
