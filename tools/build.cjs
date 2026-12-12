const { spawnSync } = require('node:child_process');

// Keep post dates consistent on Windows, CI, and Cloudflare Pages.
const result = spawnSync(process.execPath, [require.resolve('hexo/bin/hexo'), 'generate'], {
  stdio: 'inherit',
  env: { ...process.env, TZ: 'Asia/Tokyo' },
});
if (result.error) throw result.error;
process.exit(result.status ?? 1);
