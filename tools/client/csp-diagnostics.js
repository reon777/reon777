(function () {
  'use strict';
  // Opt-in, local diagnostics only. Do not log paths, queries, script samples or tokens.
  if (new URLSearchParams(location.search).get('csp-debug') !== '1') return;
  const seen = new Set();
  function summarizeURI(value) {
    if (!value) return '';
    if (['inline', 'eval', 'wasm-eval'].includes(value)) return value;
    // Browsers can report only the scheme, without a colon, for opaque URLs.
    if (['blob', 'data'].includes(value)) return value + ':';
    try {
      const url = new URL(value);
      return /^https?:$/.test(url.protocol) ? url.origin : url.protocol;
    } catch (_) {
      return 'other';
    }
  }
  document.addEventListener('securitypolicyviolation', function (event) {
    if (event.disposition !== 'report') return;
    const item = {
      directive: event.effectiveDirective,
      source: summarizeURI(event.blockedURI),
      initiator: summarizeURI(event.sourceFile),
      line: event.lineNumber || 0,
    };
    const key = JSON.stringify(item);
    if (seen.has(key)) return;
    seen.add(key);
    console.info('[CSP report-only] ' + key);
  });
  console.info('[CSP diagnostics] enabled (local only)');
}());
