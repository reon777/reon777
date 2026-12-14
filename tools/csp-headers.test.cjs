const { test } = require('node:test');
const assert = require('node:assert/strict');
const { renderHeaders } = require('./csp-headers.cjs');
const hash = `sha256-${'A'.repeat(43)}=`;
const template = "/*\n  Content-Security-Policy: frame-ancestors 'self'\n  Content-Security-Policy-Report-Only: script-src 'self' {{SCRIPT_HASHES}}; object-src 'none'\n";

test('reviewed hashes only affect the report-only policy and are deduplicated', () => {
  const output = renderHeaders(template, [{ hash }, { hash }]);
  assert.equal(output.split(hash).length, 2);
  assert.ok(output.includes("Content-Security-Policy: frame-ancestors 'self'\n"));
  assert.ok(output.includes(`script-src 'self' '${hash}';`));
});

test('rejects source expressions disguised as hashes', () => {
  assert.throws(() => renderHeaders(template, [{ hash: "'unsafe-inline'" }]), /Invalid/);
  assert.throws(() => renderHeaders(template, []), /Missing/);
});

test('rejects missing, duplicate or enforcement-policy markers', () => {
  assert.throws(() => renderHeaders(template.replace('{{SCRIPT_HASHES}}', ''), [{ hash }]));
  assert.throws(() => renderHeaders(template + '{{SCRIPT_HASHES}}', [{ hash }]));
  assert.throws(() => renderHeaders(template.replace('Content-Security-Policy-Report-Only:', 'Content-Security-Policy:'), [{ hash }]));
});

test('fails before deploying a header over the Cloudflare line limit', () => {
  assert.throws(() => renderHeaders(template.replace('; object-src', ' '.repeat(2000) + '; object-src'), [{ hash }]), /2000/);
});
