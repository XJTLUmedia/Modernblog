import { build, transform } from 'esbuild'
import { zipSync } from 'fflate'
import { copyFile, mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'
import { JSDOM } from 'jsdom'
import path from 'node:path'

const root = fileURLToPath(new URL('../', import.meta.url))
const output = path.join(root, 'public/learn')
await mkdir(output, { recursive: true })
const toolbar = path.join(root, 'build/modernblog-extension')
await mkdir(toolbar, { recursive: true })
// Keep archives identical across LF and CRLF checkouts.
const textFile = async (file) => (await readFile(file, 'utf8')).replace(/\r\n?/g, '\n')
const copyText = async (from, to) => writeFile(to, await textFile(from))
const license = await textFile(path.join(root, 'LICENSE'))
const all = new Map([['ModernBlog', license]])

// A classic script can load from an extracted ZIP even when fetch(file:) and
// module workers are unavailable. Keep every OCR byte out of the normal reader.
const wasm = path.join(root, 'node_modules/tesseract-wasm/dist')
const packed = async file => JSON.stringify(gzipSync(await readFile(file), { level: 9 }).toString('base64'))
// Emscripten resolves the core's URL eagerly even with wasmBinary supplied.
// A blob: URL has no relative base. Give the bundled worker a valid local base.
const worker = await transform(await textFile(path.join(wasm, 'tesseract-worker.js')), {
  minify: true, legalComments: 'inline', define: { 'location.href': '"file:///tesseract-worker.js"' },
})
const recognition = {
  'import.meta.url': '""',
  __OCR_WORKER__: JSON.stringify(worker.code),
  __OCR_WASM__: await packed(path.join(wasm, 'tesseract-core.wasm')),
  __OCR_FALLBACK__: await packed(path.join(wasm, 'tesseract-core-fallback.wasm')),
  __OCR_ENGLISH__: JSON.stringify((await readFile(path.join(root,
    'node_modules/@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz'))).toString('base64')),
}

for (const [source, name] of [
  ['reader', 'modern-quiz'],
  ['auto', 'modern-quiz-auto'],
  ['toolbar', 'quiz-page'],
  ['capture', 'capture'],
  ['study', 'study'],
  ['studio', 'studio'],
  ['generator', 'generator'],
  ['ocr', 'ocr'],
]) {
  const inExtension = ['toolbar', 'study', 'capture'].includes(source)
  const bundle = await build({
    absWorkingDir: root,
    entryPoints: ['widget/' + source + '.ts'],
    bundle: true,
    format: 'iife',
    globalName: source === 'ocr' ? 'ModernBlogOCR' : undefined,
    target: 'es2022',
    minify: true,
    legalComments: 'inline',
    write: false,
    metafile: true,
    define: {
      ...(source === 'ocr' ? recognition : {}),
      'process.env.NODE_ENV': '"production"',
      __MODERNBLOG_EXTENSION__: String(inExtension),
    },
  })
  const licenses = new Map([['ModernBlog', license]])
  for (const file of Object.keys(bundle.metafile.inputs).sort()) {
    const pkg = file.match(/^(.*node_modules\/(@[^/]+\/)?[^/]+)\//)?.[1]
    if (!pkg || licenses.has(pkg)) continue
    const directory = path.join(root, pkg)
    const notice = (await readdir(directory)).find((s) => /^licen[cs]e(\.|$)/i.test(s))
    if (!notice) throw new Error('Missing license for ' + pkg)
    const text = await textFile(path.join(directory, notice))
    licenses.set(pkg, text)
    all.set(pkg, text)
  }
  const bytes = bundle.outputFiles[0].text
  const notices = [...new Set(licenses.values())].join('\n').replaceAll('*/', '* /')
  const result = '/*! ModernBlog · https://github.com/XJTLUmedia/Modernblog\n' + notices + '\n*/\n' + bytes
  await writeFile(path.join(inExtension ? toolbar : output, name + '.js'), result)
  console.log(name + '.js · ' + (gzipSync(result).length / 1024).toFixed(1) + ' KiB gzip')
}
const extensionFiles = ['manifest.json', 'worker.js', 'study.html', 'study.css', 'mark16.png', 'mark48.png', 'mark128.png']
for (const file of extensionFiles) {
  const copy = file.endsWith('.png') ? copyFile : copyText
  await copy(path.join(root, 'widget/extension', file), path.join(toolbar, file))
}
async function zipFiles(dir, files, dest) {
  const inputs = {}
  for (const file of files)
    inputs[file] = [await readFile(path.join(dir, file)), { mtime: new Date(2026, 11, 25, 0, 0, 0) }]
  await writeFile(dest, zipSync(inputs, { level: 9 }))
}
await zipFiles(toolbar, [...extensionFiles, 'quiz-page.js', 'capture.js', 'study.js'], path.join(output, 'modernblog-extension.zip'))
// PDF.js needs its own decoders for CCITT, JBIG2 and JPEG 2000 page images.
// Expose only the bundled binaries to its BinaryDataFactory, including offline.
const codecs = {}
for (const file of ['jbig2.wasm', 'openjpeg.wasm', 'qcms_bg.wasm'])
  codecs[file] = (await readFile(path.join(root, 'node_modules/pdfjs-dist/wasm', file))).toString('base64')
for (const entry of ['pdf', 'pdf.worker']) {
  await build({
    absWorkingDir: root,
    entryPoints: ['node_modules/pdfjs-dist/legacy/build/' + entry + '.mjs'],
    outfile: path.join(output, entry + '.js'),
    format: 'iife', target: 'es2022', minify: true, legalComments: 'inline',
    define: { 'import.meta.url': '""' },
    footer: entry === 'pdf' ? { js: 'globalThis.ModernBlogPDFCodecs=' + JSON.stringify(codecs) + ';' } : undefined,
  })
}
all.set('node_modules/pdfjs-dist', await textFile(path.join(root, 'node_modules/pdfjs-dist/LICENSE')))
for (const file of ['JBIG2', 'OPENJPEG', 'QCMS', 'PDFJS_JBIG2', 'PDFJS_OPENJPEG', 'PDFJS_QCMS'])
  all.set('pdfjs-dist/wasm/' + file, await textFile(path.join(root, 'node_modules/pdfjs-dist/wasm/LICENSE_' + file)))
all.set('Leptonica 1.83.1 · https://github.com/DanBloomberg/leptonica',
  await textFile(path.join(root, 'widget/leptonica-license.txt')))
all.set('Tesseract OCR 5.3.0 · https://github.com/tesseract-ocr/tesseract\n' +
  'English trained data · https://github.com/naptha/tessdata (4.0.0_best_int)\n' +
  'Comlink · Copyright 2019 Google LLC', await textFile(path.join(root, 'node_modules/comlink/LICENSE')))
const notices = Array.from(all, ([name, body]) => name + '\n\n' + body).join('\n\n')
await writeFile(path.join(output, 'licenses.txt'), notices)
for (const file of [
  'index.html',
  'automatic-quizzes.html',
  'extension-privacy.html',
  'studio.html',
  'lesson.js',
  'cache.json',
  'mark.svg',
  'launch-llama-badge.png',
  'site.css',
  'studio.css',
  'generator.css',
]) {
  // PNG is binary; UTF-8 normalization corrupts the Launch Llama badge.
  const copy = file.endsWith('.png') ? copyFile : copyText
  await copy(path.join(root, 'widget/site', file), path.join(output, file))
}
const demoFiles = ['demos/study.css', 'demos/cell-transport/index.html', 'demos/transcript-review/index.html']
for (const file of demoFiles) {
  await mkdir(path.dirname(path.join(output, file)), { recursive: true })
  await copyText(path.join(root, 'widget/site', file), path.join(output, file))
}
await writeFile(path.join(output, '.nojekyll'), '')
await copyFile(path.join(root, 'docs/preview.png'), path.join(output, 'preview.png'))
await copyFile(path.join(root, 'docs/walkthrough.mp4'), path.join(output, 'walkthrough.mp4'))
const lesson = new JSDOM(await readFile(path.join(output, 'index.html'), 'utf8'))
const doc = lesson.window.document
for (const node of doc.querySelectorAll('#article-text code')) {
  node.replaceWith('`' + node.textContent + '`')
}
const article = Array.from(doc.querySelectorAll('#article-text h2,#article-text h3,#article-text p'), (node) => {
  const prefix = node.localName === 'h2' ? '# ' : node.localName === 'h3' ? '## ' : ''
  return prefix + node.textContent.trim()
}).join('\n\n')
lesson.window.close()
await writeFile(path.join(output, 'cache.md'), article + '\n')
// Embed the bundled lesson as data so both modes work from an extracted ZIP,
// including browsers that block file-to-file fetch requests.
const tutorial = JSON.stringify({
  article, quiz: JSON.parse(await readFile(path.join(output, 'cache.json'), 'utf8')),
}).replaceAll('<', '\\u003c')
for (const entry of ['index.html', 'studio.html']) {
  const file = path.join(output, entry)
  const markup = await readFile(file, 'utf8')
  await writeFile(file, markup.replace('</head>', () =>
    '  <script type="application/json" id="tutorial-data">' + tutorial + '</script>\n</head>'))
}
const staticFiles = [
  '.nojekyll',
  'index.html',
  'automatic-quizzes.html',
  'extension-privacy.html',
  'studio.html',
  'lesson.js',
  'cache.json',
  'cache.md',
  'mark.svg',
  'launch-llama-badge.png',
  'site.css',
  'studio.css',
  'generator.css',
  'modern-quiz.js',
  'modern-quiz-auto.js',
  'studio.js',
  'generator.js',
  'pdf.js',
  'pdf.worker.js',
  'ocr.js',
  'licenses.txt',
  'preview.png',
  'walkthrough.mp4',
  'modernblog-extension.zip',
  ...demoFiles,
]
const extension = JSON.parse(await readFile(path.join(toolbar, 'manifest.json'), 'utf8'))
await zipFiles(output, staticFiles, path.join(root, 'build/modernblog-widget-v' + extension.version + '.zip'))
