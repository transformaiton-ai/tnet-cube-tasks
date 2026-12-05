import { readFileSync as read, writeFileSync } from 'node:fs'
const src = (name) => read(new URL('app/' + name, import.meta.url), 'utf8')
const js = ['scheduler.mjs', 'model.mjs', 'ui.mjs']
  .map((f) =>
    src(f)
      .replace(/^import [\s\S]*?from [^\n]+/gm, '')
      .replace(/^export /gm, ''),
  )
  .join('\n')
const image = read(new URL('app/alo.jpg', import.meta.url)).toString('base64')
const html = src('index.html')
  .replace(/<meta http-equiv=.*>/, '')
  .replace(
    '<link rel="stylesheet" href="style.css">',
    () => '<style>' + src('style.css') + '</style>',
  )
  .replace(
    /<script.*<\/script>/,
    () =>
      '<script type="module">' +
      js.replace('alo.jpg', 'data:image/jpeg;base64,' + image) +
      '</script>',
  )
writeFileSync(new URL('TNet-Cube-Tasks.html', import.meta.url), html)
