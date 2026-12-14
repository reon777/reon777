const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');

hexo.extend.generator.register('csp-diagnostics', () => ({
  path: 'js/csp-diagnostics.js',
  data: readFileSync(resolve(__dirname, '../tools/client/csp-diagnostics.js'), 'utf8'),
}));
// Install before theme/third-party scripts so early violations can be observed.
hexo.extend.injector.register('head_begin', '<script src="/js/csp-diagnostics.js"></script>');
