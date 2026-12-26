import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises'

// Keep the installable browser package independent of the blog and its install hooks.
const dir = new URL('../build/reader/', import.meta.url)
await mkdir(dir, { recursive: true })
await copyFile(new URL('../public/learn/modern-quiz.js', import.meta.url), new URL('modern-quiz.js', dir))
await copyFile(
  new URL('../public/learn/modern-quiz-auto.js', import.meta.url),
  new URL('modern-quiz-auto.js', dir),
)
const license = await readFile(new URL('../LICENSE', import.meta.url), 'utf8')
await writeFile(new URL('LICENSE', dir), license.replace(/\r\n?/g, '\n'))
const manifest = {
  name: 'modernblog-quiz',
  version: JSON.parse(await readFile(new URL('extension/manifest.json', import.meta.url), 'utf8')).version,
  private: true,
  description: 'Source-linked article quizzes with local FSRS scheduling',
  license: 'MIT',
  homepage: 'https://xjtlumedia.github.io/Modernblog/',
  repository: 'github:XJTLUmedia/Modernblog',
  main: './modern-quiz.js',
  types: './index.d.ts',
  sideEffects: true,
  exports: {
    '.': { types: './index.d.ts', default: './modern-quiz.js' },
    './auto': { types: './index.d.ts', default: './modern-quiz-auto.js' },
    './modern-quiz.js': './modern-quiz.js',
    './modern-quiz-auto.js': './modern-quiz-auto.js',
    './package.json': './package.json',
  },
  files: ['modern-quiz.js', 'modern-quiz-auto.js', 'index.d.ts'],
}
await writeFile(new URL('package.json', dir), JSON.stringify(manifest, null, 2) + '\n')
await writeFile(
  new URL('index.d.ts', dir),
  `export {}
declare global {
  interface HTMLElementTagNameMap {
    'modern-quiz': HTMLElement
    'modern-quiz-auto': HTMLElement & {refresh():void}
  }
}
`,
)
await writeFile(
  new URL('README.md', dir),
  `# ModernBlog Quiz

Import \`modernblog-quiz/auto\` in your browser entry point for automatic article detection and local quiz generation. Use a single import per site.

For a hand-reviewed quiz, import \`modernblog-quiz\` in your browser entry point to register \`<modern-quiz>\`.
In a server-rendered app, load it in a client-only lifecycle hook.
Use the [editor](https://xjtlumedia.github.io/Modernblog/studio.html) to export reviewed quiz JSON.
Set the element's \`src\` to the published JSON URL or set \`data-quiz\` to the serialized JSON.

[Publishing guide](https://github.com/XJTLUmedia/Modernblog/blob/master/docs/publishing.md)
`,
)
