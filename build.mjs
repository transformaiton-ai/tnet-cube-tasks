import { readFileSync as read, writeFileSync } from 'node:fs'
const src = (name) => read(new URL('app/' + name, import.meta.url), 'utf8')
const js = ['scheduler.mjs', 'model.mjs', 'ui.mjs']
  .map((f) =>
    src(f)
      .replace(/^import [\s\S]*?from [^\n]+/gm, '')
      .replace(/^export /gm, ''),
  )
  .join('\n')
const html = src('index.html')
  .replace(/<meta http-equiv=.*>/, '')
  .replace(
    '<link rel="stylesheet" href="style.css">',
    () => '<style>' + src('style.css') + '</style>',
  )
  .replace(
    /<script.*<\/script>/,
    () => '<script type="module">' + js + '</script>',
  )
const bundled = html.replace(
  /(?:mascot-[\w-]+\.png|brand\.png|[\w-]+\.woff2)/g,
  (f) =>
    'data:' +
    (f.endsWith('png') ? 'image/png' : 'font/woff2') +
    ';base64,' +
    read(new URL('app/' + f, import.meta.url)).toString('base64'),
)
writeFileSync(new URL('TNet-Cube-Tasks.html', import.meta.url), bundled)
