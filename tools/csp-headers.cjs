// Only reviewed hashes are allowed; never trust every script found in generated HTML.
function renderHeaders(template, entries) {
  const marker = '{{SCRIPT_HASHES}}';
  if (template.split(marker).length !== 2) throw new Error('Expected one CSP hash marker');
  const line = template.split(/\r?\n/).find(line => line.includes(marker));
  if (!/^\s+Content-Security-Policy-Report-Only:.*script-src [^;]*\{\{SCRIPT_HASHES\}\}/.test(line)) {
    throw new Error('Hashes must be in the report-only script-src directive');
  }
  if (!Array.isArray(entries) || entries.length === 0) throw new Error('Missing reviewed hashes');
  const hashes = entries.map(entry => {
    if (!/^sha256-[A-Za-z0-9+/]{43}=$/.test(entry.hash)) throw new Error('Invalid CSP hash');
    return `'${entry.hash}'`;
  });
  const output = template.replace(marker, [...new Set(hashes)].sort().join(' '));
  if (output.split(/\r?\n/).some(line => Buffer.byteLength(line, 'utf8') > 2000)) {
    throw new Error('Cloudflare Pages header line exceeds 2000 bytes');
  }
  return output;
}

module.exports = { renderHeaders };
