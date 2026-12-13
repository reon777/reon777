const { spawnSync } = require('node:child_process');
const { copyFileSync } = require('node:fs');
const { resolve } = require('node:path');

// Keep post dates consistent on Windows, CI, and Cloudflare Pages.
const result = spawnSync(process.execPath, [require.resolve('hexo/bin/hexo'), 'generate'], {
  stdio: 'inherit',
  env: { ...process.env, TZ: 'Asia/Tokyo' },
});
if (result.error) throw result.error;
if (result.status === 0) {
  copyFileSync(resolve(__dirname, '../deployment/_headers'), resolve(__dirname, '../public/_headers'));
}
process.exit(result.status ?? 1);
