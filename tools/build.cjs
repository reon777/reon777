const { spawnSync } = require('node:child_process');
const { readFileSync, writeFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { renderHeaders } = require('./csp-headers.cjs');

const headers = renderHeaders(
  readFileSync(resolve(__dirname, '../deployment/_headers'), 'utf8'),
  JSON.parse(readFileSync(resolve(__dirname, '../deployment/csp-script-hashes.json'), 'utf8'))
);

// Keep post dates consistent on Windows, CI, and Cloudflare Pages.
const result = spawnSync(process.execPath, [require.resolve('hexo/bin/hexo'), 'generate'], {
  stdio: 'inherit',
  env: { ...process.env, TZ: 'Asia/Tokyo' },
});
if (result.error) throw result.error;
if (result.status === 0) {
  writeFileSync(resolve(__dirname, '../public/_headers'), headers);
}
process.exit(result.status ?? 1);
