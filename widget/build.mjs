import { build } from 'esbuild'
import { copyFile, mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'
import { load } from 'cheerio'
import path from 'node:path'

const root = fileURLToPath(new URL('../', import.meta.url))
const output = path.join(root, 'public/learn')
await mkdir(output, { recursive: true })
const license = await readFile(path.join(root, 'LICENSE'), 'utf8')
const all = new Map([['ModernBlog', license]])

for (const [source, name] of [
  ['reader', 'modern-quiz'],
  ['studio', 'studio'],
]) {
  const bundle = await build({
    absWorkingDir: root,
    entryPoints: ['widget/' + source + '.ts'],
    bundle: true,
    format: 'iife',
    target: 'es2022',
    minify: true,
    legalComments: 'inline',
    write: false,
    metafile: true,
    define: { 'process.env.NODE_ENV': '"production"' },
  })
  const licenses = new Map([['ModernBlog', license]])
  for (const file of Object.keys(bundle.metafile.inputs).sort()) {
    const pkg = file.match(/^(.*node_modules\/(@[^/]+\/)?[^/]+)\//)?.[1]
    if (!pkg || licenses.has(pkg)) continue
    const directory = path.join(root, pkg)
    const notice = (await readdir(directory)).find((s) => /^licen[cs]e(\.|$)/i.test(s))
    if (!notice) throw new Error('Missing license for ' + pkg)
    const text = await readFile(path.join(directory, notice), 'utf8')
    licenses.set(pkg, text)
    all.set(pkg, text)
  }
  const bytes = bundle.outputFiles[0].text
  const notices = [...new Set(licenses.values())].join('\n').replaceAll('*/', '* /')
  const result = '/*! ModernBlog · https://github.com/XJTLUmedia/Modernblog\n' + notices + '\n*/\n' + bytes
  await writeFile(path.join(output, name + '.js'), result)
  console.log(name + '.js · ' + (gzipSync(result).length / 1024).toFixed(1) + ' KiB gzip')
}
const notices = Array.from(all, ([name, body]) => name + '\n\n' + body).join('\n\n')
await writeFile(path.join(output, 'licenses.txt'), notices)
for (const file of ['index.html', 'studio.html', 'cache.json', 'mark.svg', 'site.css', 'studio.css']) {
  await copyFile(path.join(root, 'widget/site', file), path.join(output, file))
}
await writeFile(path.join(output, '.nojekyll'), '')
await copyFile(path.join(root, 'docs/preview.png'), path.join(output, 'preview.png'))
const $ = load(await readFile(path.join(output, 'index.html'), 'utf8'))
$('.paper code').each((_, node) => {
  $(node).replaceWith('`' + $(node).text() + '`')
})
const article = $('.paper h2,.paper h3,.paper p')
  .map((_, node) => {
    const prefix = node.tagName === 'h2' ? '# ' : node.tagName === 'h3' ? '## ' : ''
    return prefix + $(node).text().trim()
  })
  .get()
  .join('\n\n')
await writeFile(path.join(output, 'cache.md'), article + '\n')
