import { copyFile, mkdir, writeFile } from 'node:fs/promises'

// Keep the installable browser package independent of the blog and its install hooks.
const dir = new URL('../build/reader/', import.meta.url)
await mkdir(dir, { recursive: true })
await copyFile(new URL('../public/learn/modern-quiz.js', import.meta.url), new URL('modern-quiz.js', dir))
await copyFile(new URL('../LICENSE', import.meta.url), new URL('LICENSE', dir))
const manifest = {
  name: 'modernblog-quiz',
  version: '1.0.1',
  private: true,
  description: 'Source-linked article quizzes with local FSRS scheduling',
  license: 'MIT',
  homepage: 'https://xjtlumedia.github.io/Modernblog/',
  repository: 'github:XJTLUmedia/Modernblog',
  main: './modern-quiz.js',
  types: './index.d.ts',
  sideEffects: true,
  files: ['modern-quiz.js', 'index.d.ts'],
}
await writeFile(new URL('package.json', dir), JSON.stringify(manifest, null, 2) + '\n')
await writeFile(new URL('index.d.ts', dir), `export {}
declare global {
  interface HTMLElementTagNameMap {
    'modern-quiz': HTMLElement
  }
}
`)
await writeFile(new URL('README.md', dir), `# ModernBlog Quiz

Import \`modernblog-quiz\` in your browser entry point to register \`<modern-quiz>\`.
In a server-rendered app, load it in a client-only lifecycle hook.
Use the [editor](https://xjtlumedia.github.io/Modernblog/studio.html) to export reviewed quiz JSON.
Set the element's \`src\` to the published JSON URL or set \`data-quiz\` to the serialized JSON.

[Publishing guide](https://github.com/XJTLUmedia/Modernblog/blob/master/docs/publishing.md)
`)
