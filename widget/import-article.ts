import { Readability } from '@mozilla/readability'
import { parse, type DefaultTreeAdapterTypes as Tree } from 'parse5'
import { checkSources } from './generate'
import { markdownBlocks, plainBlocks } from './markdown'
import { normalize, parseQuiz, type Quiz } from './model'
import { readPassages } from './passages'
import { sourceBlocks, type Block } from './source'
import { draftBlocks, draftLimit } from './save-draft'
import { readPDF } from './pdf-file'

export type Reading = { title: string; blocks: Block[]; via: string; draft?: Quiz; answerId?: number; notice?: string }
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
  const result: Block[] = []
  let chars = 0
  for (const block of blocks) {
    const text = normalize(block.text)
    if (text.length < 10) continue
    chars += text.length
    result.push(...sourceBlocks({ ...block, text }))
  }
  checkAccess(title, result.slice(0, 3).map(b => b.text).join(' '))
  if (chars < 30)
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
  'main', 'article', 'section', 'div', 'p', 'ul', 'ol', 'li', 'dl', 'dd', 'dt', 'blockquote', 'a', 'figcaption', 'header',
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
          (name === 'rel' && value.split(/\s+/).includes('sponsored')) ||
          (name === 'contenteditable' && value !== 'false') ||
          (name === 'role' && /^(navigation|banner|menu|dialog|complementary|contentinfo|button|textbox|alert|status)$/.test(value)) ||
          (name === 'style' && /display\s*:\s*none|visibility\s*:\s*hidden|content-visibility\s*:\s*hidden|opacity\s*:\s*0(?:[;!\s]|$)|filter\s*:\s*blur/i.test(value)) ||
          ((name === 'id' || name === 'class') &&
            /(?:^|\s)(?:paywall|paywall-cta|sidebar|related-posts|latest-carousel|usa-banner|modal|advertisement|partner-courses|promo|promotion|sponsored|sponsor|newsletter|comments?|cookie-banner|pagination|breadcrumbs?|toc|mw-editsection|reflist|references|footnotes|hatnote|navbox|infobox|noprint|visually-hidden|sr-only)(?:$|\s)/i.test(value))) return
      }
      if (structural.has(tag)) {
        const role = node.attrs.find(a => a.name === 'role')?.value
        const element = doc.createElement(role === 'heading' ? 'h2' : role === 'paragraph' ? 'p' : tag)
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
  const all = readPassages(doc.body, false)
  const sizes = new Map<HTMLElement, number>()
  for (const { node, text } of all) {
    const article = node.closest('article')
    if (article) sizes.set(article, (sizes.get(article) || 0) + text.length)
  }
  const [first, second] = [...sizes].sort((a, b) => b[1] - a[1])
  const story = first && first[1] >= 100 && (!second || second[1] < first[1] * 0.55) ? first[0] : null
  const scope = doc.querySelector('[data-transcription]') || story || doc.querySelector('main') || doc.body
  const heading = scope.querySelector('h1')?.textContent || doc.querySelector('h1')?.textContent
  checkAccess(doc.title, scope.textContent || '')
  // Readability may discard short sections. Use it for metadata and recovery,
  // never as a filter over text already present in the sanitized document.
  const parsed = (!all.length || (!title && !heading && !doc.title)) && new Readability<Element>(doc.cloneNode(true) as Document, {
    serializer: node => node as Element, disableJSONLD: true, charThreshold: 140,
  }).parse() || undefined
  if (!all.length && parsed?.content instanceof HTMLElement) all.push(...readPassages(parsed.content, false))
  const scoped = all.some(p => scope.contains(p.node) && p.text.length >= 30)
  const blocks = all.map(({ node, text, section, hints }) => ({
    text, section, hints, outside: scoped && !scope.contains(node),
  }))
  return reading(title || heading || parsed?.title || doc.title || fallback, blocks, via)
}

export function textReading(raw: string, fallback: string, via: string, plain = false): Reading {
  const text = raw.trim()
  if (!text) throw new ImportError('Paste the text of an article with several paragraphs.')
  if (text.length > 500_000) throw new ImportError('Choose a text article under 500,000 characters.')
  const heading = plain ? '' : text.match(/^#[ \t]+([^\r\n]+)/)?.[1]
  const blocks = plain ? plainBlocks(text) : markdownBlocks(text)
  return reading(heading || fallback, blocks, via)
}

export async function fileReading(file: File, signal = new AbortController().signal,
  status: (message: string) => void = () => {}, forceOCR = false): Promise<Reading> {
  const title = file.name.replace(/\.[a-z]+$/i, '')
  if (/\.pdf$/i.test(file.name) || file.type === 'application/pdf') {
    try {
      const { blocks, recognized, skipped } = await readPDF(file, signal, status, forceOCR)
      const notice = [
        recognized ? 'Check pages marked OCR against the original scan, especially names and numbers.' : '',
        skipped.length ? 'No new text recognized on ' + (skipped.length === 1 ? 'page ' : 'pages ') +
          skipped.slice(0, 10).join(', ') + (skipped.length > 10 ? ' and ' + (skipped.length - 10) + ' more' : '') +
          '. Any selectable text was kept.' : '',
      ].filter(Boolean).join(' ')
      const via = 'Local PDF' + (recognized ? ' · OCR on ' + recognized + (recognized === 1 ? ' page' : ' pages') : '')
      return { title: normalize(title).slice(0, 180) || 'PDF notes', blocks, via, notice }
    } catch (error) {
      signal.throwIfAborted()
      throw new ImportError(error instanceof Error ? error.message : 'Unable to read this PDF. Try pasting its text.')
    }
  }
  if (file.size > (/\.json$/i.test(file.name) ? draftLimit : byteLimit))
    throw new ImportError('Choose an article up to 2 MiB or a saved draft up to 8 MiB.')
  const raw = await file.text()
  if (/\.html?$/i.test(file.name)) return htmlReading(raw, title, 'Local HTML')
  if (/\.(txt|md|markdown)$/i.test(file.name)) return textReading(raw, title, 'Local file', /\.txt$/i.test(file.name))
  if (!/\.json$/i.test(file.name)) throw new ImportError('Choose a PDF, HTML, Markdown, text or ModernBlog draft file.')
  try {
    const data = JSON.parse(raw)
    const blocks = draftBlocks(data)
    const quiz = checkSources(parseQuiz(JSON.stringify(data.draft)), blocks.map(b => b.text))
    return { title: quiz.title, via: 'Saved draft', draft: quiz, blocks }
  } catch {
    throw new ImportError('Choose a ModernBlog draft that includes its matching source passages.')
  }
}
