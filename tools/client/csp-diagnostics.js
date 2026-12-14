(function () {
  'use strict';
  // Opt-in, local diagnostics only. Do not log paths, queries, script samples or tokens.
  if (new URLSearchParams(location.search).get('csp-debug') !== '1') return;
  const seen = new Set();
  document.addEventListener('securitypolicyviolation', function (event) {
    if (event.disposition !== 'report') return;
    let source = event.blockedURI;
    if (!['inline', 'eval', 'wasm-eval', ''].includes(source)) {
      try {
        const url = new URL(source);
        source = /^https?:$/.test(url.protocol) ? url.origin : url.protocol;
      } catch (_) {
        source = 'other';
      }
    }
    const item = { directive: event.effectiveDirective, source };
    const key = JSON.stringify(item);
    if (seen.has(key)) return;
    seen.add(key);
    console.info('[CSP report-only] ' + key);
  });
  console.info('[CSP diagnostics] enabled (local only)');
}());
