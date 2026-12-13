// Preserve existing <!-- toc --> markers without the deprecated hexo-toc package.
// Run before Hexo splits excerpts so lists also appear correctly in previews.
hexo.extend.filter.register('after_post_render', function (data) {
  if (typeof data.content !== 'string' || !/<!--\s*toc\s*-->/i.test(data.content)) {
    return data;
  }

  const toc = hexo.extend.helper.get('toc');
  const list = toc.call(this, data.content, { list_number: false });
  data.content = data.content.replace(/<!--\s*toc\s*-->/gi, () => list);
  return data;
}, 5);
