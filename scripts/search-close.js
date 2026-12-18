// Icarus closes the search panel but does not cancel its javascript:; link.
// Cancel only that no-op navigation; preserve the theme's click/focus behavior.
const script = `document.addEventListener('click', function (event) {
  const close = event.target.closest && event.target.closest('a.searchbox-close');
  if (close && close.getAttribute('href') === 'javascript:;') {
    event.preventDefault();
  }
});
`;

hexo.extend.generator.register('search-close', () => ({
  path: 'js/search-close.js', data: script,
}));
hexo.extend.injector.register('body_end', '<script src="/js/search-close.js"></script>');
