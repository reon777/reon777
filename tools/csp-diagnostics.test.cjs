const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');
const code = readFileSync(join(__dirname, 'client/csp-diagnostics.js'), 'utf8');
function setup(search) {
  const logs = [];
  let listener;
  vm.runInNewContext(code, {
    URL, URLSearchParams, location: { search },
    document: { addEventListener: (name, fn) => { assert.equal(name, 'securitypolicyviolation'); listener = fn; } },
    console: { info: line => logs.push(line) },
  });
  return { logs, listener };
}
test('does nothing unless explicitly enabled', () => {
  for (const query of ['', '?csp-debug=0']) {
    const state = setup(query);
    assert.equal(state.listener, undefined);
    assert.deepEqual(state.logs, []);
  }
});
test('logs report-only violations once and removes URL secrets', () => {
  const state = setup('?csp-debug=1');
  const event = { disposition: 'report', effectiveDirective: 'connect-src', blockedURI: 'https://example.com/private?token=SECRET' };
  state.listener(event);
  state.listener(event);
  state.listener({ ...event, disposition: 'enforce' });
  assert.equal(state.logs.length, 2);
  assert.ok(state.logs[1].includes('https://example.com'));
  assert.ok(!state.logs[1].includes('private') && !state.logs[1].includes('SECRET'));
});
test('does not expose data URLs or script contents', () => {
  const state = setup('?csp-debug=1');
  state.listener({ disposition: 'report', effectiveDirective: 'img-src', blockedURI: 'data:text/plain,SECRET', sample: 'SECRET' });
  assert.ok(state.logs[1].includes('data:'));
  assert.ok(!state.logs[1].includes('SECRET'));
});
