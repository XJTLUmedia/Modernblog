import { Readability } from '@mozilla/readability'
import { parse, type DefaultTreeAdapterTypes as Tree } from 'parse5'
import { checkSources, type Block } from './generate'
import { markdownBlocks } from './markdown'
import { normalize, parseQuiz, type Quiz } from './model'

export type Reading = { title: string; blocks: Block[]; via: string; draft?: Quiz; answerId?: number }
export const byteLimit = 2 * 1024 * 1024

export class ImportError extends Error {
  constructor(message: string, readonly retryReader = false) {
    super(message)
  }
}

const barrier = /^(?:access denied|forbidden|request (?:blocked|rejected)|attention required!?\s*\|?\s*cloudflare|just a moment[.!…]*|one moment,? please[.!…]*|pardon our interruption|sorry, you have been blocked|security verification|(?:40[134]|429|50[0234])(?:\b|:))|prove your humanity|you.ve been blocked by network security|captcha verification|verify (?:that )?you(?:'re| are) (?:a )?human|please (?:enable (?:javascript and )?cookies|complete the security check)|(?:subscribe|sign in|log in) to (?:continue reading|read (?:the|this|more)|access this)|checking (?:your browser|if the site connection is secure)|this content is (?:only )?available to subscribers/i
export function checkAccess(title: string, intro = '') {
  if (barrier.test(normalize(title)) || barrier.test(normalize(intro.slice(0, 500)))) {
    throw new ImportError('This site returned an access screen. Open the article and use the extension if you can read it.')
  }
}

function reading(title: string, blocks: Block[], via: string): Reading {
  const seen = new Set<string>()
  const result: Block[] = []
  let chars = 0
  for (const block of blocks) {
    const text = normalize(block.text)
    if (text.length < 10 || text.length > 6000 || seen.has(text)) continue
    if (chars + text.length > 180_000 || result.length >= 500) break
    seen.add(text)
    chars += text.length
    result.push({ text, hints: block.hints?.slice(0, 32) })
  }
  checkAccess(title, result.slice(0, 3).map(b => b.text).join(' '))
  if (chars < 80)
    throw new ImportError('This page did not provide enough readable text to generate questions.', true)
  return { title: normalize(title).slice(0, 180) || 'Imported article', blocks: result, via }
}

const skip = new Set([
  'script', 'style', 'noscript', 'link', 'meta', 'base', 'template', 'iframe', 'object',
  'video', 'svg', 'canvas', 'math', 'audio', 'img', 'form', 'input', 'select', 'textarea',
  'nav', 'footer', 'aside', 'menu', 'dialog', 'button', 'pre', 'table', 'sup', 'rt',
  'modern-quiz', 'modern-quiz-auto', 'modernblog-toolbar',
])
const structural = new Set([
  'main', 'article', 'section', 'div', 'p', 'ul', 'ol', 'li', 'dl', 'dd', 'dt', 'blockquote', 'a',
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'em', 'strong', 'b', 'i', 'code', 'dfn', 'span', 'br',
])

// Even an inert DOMParser document can start requests for third-party images.
// Build a disconnected, attribute-free tree from parse5 before running Readability.
function extract(source: string) {
  const doc = document.implementation.createHTMLDocument('')
  let count = 0
  function copy(node: Tree.Node, parent: Element, depth: number) {
    if (++count > 100_000 || depth > 160) throw new ImportError('This page is too complex. Use the extension on the open article.')
    if ('value' in node) {
      parent.append(doc.createTextNode(node.value))
      return
    }
    if (!('childNodes' in node)) return
    if ('tagName' in node) {
      const tag = node.tagName
      // Retain paragraphs in layout tables while still skipping data tables.
      const layout = tag === 'table' && node.attrs.some(({name, value}) =>
        (name === 'role' && /^(?:none|presentation)$/.test(value)) ||
        (name === 'class' && value.split(/\s+/).includes('CS_Layout_Table')))
      if (skip.has(tag) && !layout) return
      if (tag === 'title') {
        doc.title = node.childNodes.filter(n => 'value' in n).map(n => n.value).join('')
        return
      }
      for (const { name, value } of node.attrs) {
        if (name === 'hidden' || name === 'inert' || name === 'data-quiz-ignore' ||
          (name === 'aria-hidden' && value === 'true') ||
          (name === 'role' && /^(navigation|banner|menu|dialog|complementary|contentinfo|button)$/.test(value)) ||
          (name === 'style' && /display\s*:\s*none|visibility\s*:\s*hidden/i.test(value)) ||
          ((name === 'id' || name === 'class') &&
            /(?:^|\s)(?:sidebar|related-posts|latest-carousel|usa-banner|modal|advertisement|newsletter|comments?|cookie-banner|pagination|breadcrumbs?|toc|mw-editsection|reflist|references|footnotes|hatnote|navbox|infobox|noprint|visually-hidden|sr-only)(?:$|\s)/i.test(value))) return
      }
      if (structural.has(tag)) {
        const element = doc.createElement(tag)
        if (node.attrs.some(({name, value}) => name === 'class' && value.split(/\s+/).includes('prp-pages-output'))) {
          element.dataset.transcription = ''
        }
        parent.append(element)
        parent = element
      }
    }
    for (const child of node.childNodes) copy(child, parent, depth + 1)
  }
  copy(parse(source), doc.body, 0)
  return doc
}

export function htmlReading(source: string, fallback: string, via: string, title?: string): Reading {
  const doc = extract(source)
  const scope = doc.querySelector('main article, article, main') || doc.body
  const heading = scope.querySelector('h1')?.textContent || doc.querySelector('h1')?.textContent
  checkAccess(doc.title, scope.textContent || '')
  const parsed = new Readability<Element>(doc.cloneNode(true) as Document, {
    serializer: node => node as Element, disableJSONLD: true, charThreshold: 140,
  }).parse()
  const root = doc.querySelector('[data-transcription]') || parsed?.content || scope
  const blocks: Block[] = []
  for (const el of root.querySelectorAll('p,li,blockquote,dd,div')) {
    if (el.querySelector('p,li,blockquote,dd,div,section,article,h1,h2,h3,h4,h5,h6')) continue
    const text = normalize(el.textContent || '')
    if (text.length < 10) continue
    const linked = Array.from(el.querySelectorAll('a')).reduce((n, a) => n + (a.textContent?.length || 0), 0)
    if (linked > text.length / 2) continue
    const hints = Array.from(el.querySelectorAll('code,strong,b,em,dfn'), el => normalize(el.textContent || ''))
    blocks.push({ text, hints })
  }
  return reading(title || heading || parsed?.title || doc.title || fallback, blocks, via)
}

export function textReading(raw: string, fallback: string, via: string, plain = false): Reading {
  const text = raw.trim()
  if (!text) throw new ImportError('Paste the text of an article with several paragraphs.')
  if (text.length > 500_000) throw new ImportError('Choose a text article under 500,000 characters.')
  const heading = plain ? '' : text.match(/^#[ \t]+([^\r\n]+)/)?.[1]
  const blocks = plain ? text.split(/\r?\n/).map(text => ({ text })) : markdownBlocks(text)
  return reading(heading || fallback, blocks, via)
}

export async function fileReading(file: File): Promise<Reading> {
  if (file.size > byteLimit) throw new ImportError('Choose a file no larger than 2 MiB.')
  const title = file.name.replace(/\.[a-z]+$/i, '')
  const raw = await file.text()
  if (/\.html?$/i.test(file.name)) return htmlReading(raw, title, 'Local HTML')
  if (/\.(txt|md|markdown)$/i.test(file.name)) return textReading(raw, title, 'Local file', /\.txt$/i.test(file.name))
  if (!/\.json$/i.test(file.name)) throw new ImportError('Choose an HTML, Markdown, text or ModernBlog draft file.')
  try {
    const { draft, passages } = JSON.parse(raw)
    if (!Array.isArray(passages) || !passages.length || passages.length > 25 ||
      passages.some(p => typeof p !== 'string' || p.length > 6000)) throw new Error()
    const paragraphs = passages.map(normalize)
    const quiz = checkSources(parseQuiz(JSON.stringify(draft)), paragraphs)
    return { title: quiz.title, via: 'Saved draft', draft: quiz, blocks: paragraphs.map(text => ({ text })) }
  } catch {
    throw new ImportError('Choose a ModernBlog draft that includes its matching source passages.')
  }
}
