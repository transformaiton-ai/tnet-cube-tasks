import { readFileSync as read, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
// Use node build.mjs --compact for the smaller, single-file GitHub download.
// Standard builds keep the original PNGs and need only Node.
const compact = process.argv.includes('--compact')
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
  (f) => {
    const data = read(new URL('app/' + f, import.meta.url))
    if (compact && f.startsWith('mascot-')) {
      const webp = execFileSync('convert', ['png:-', '-quality', '88', 'webp:-'], { input: data })
      return 'data:image/webp;base64,' + webp.toString('base64')
    }
    const mime = f.endsWith('png') ? 'image/png' : 'font/woff2'
    return 'data:' + mime + ';base64,' + data.toString('base64')
  },
)
writeFileSync(new URL('TNet-Cube-Tasks.html', import.meta.url), bundled)
