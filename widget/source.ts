import { normalize, type Quiz } from './model'

export type Block = {
  text: string
  hints?: string[]
  section?: string
  // Additional readable prose outside a detected article is available on request.
  outside?: boolean
  // Keep uncertain OCR visible without using it as a question or an alternative.
  reviewOnly?: boolean
}

export function topicsFor(quiz: Quiz, blocks: Block[]) {
  const map = new Map<string, string>()
  for (const q of quiz.questions) {
    const block = blocks.find(b => b.text.includes(normalize(q.quote)))
    if (block?.section) map.set(q.id, block.section)
  }
  return map
}

export type Scope = {
  passages?: 'page' | ReadonlySet<string>
  count?: number
  detailsOnly?: boolean
}

// Text can recur in different sections or even twice under the same heading.
// An unrelated paragraph inserted earlier must not shift a custom selection.
export function passageKeys(blocks: Block[]) {
  const keys = new Map<Block, string>()
  const seen = new Map<string, number>()
  for (const block of blocks) {
    const key = JSON.stringify([block.section || '', !!block.outside, block.text])
    const index = seen.get(key) ?? 0
    keys.set(block, index + ':' + key)
    seen.set(key, index + 1)
  }
  return keys
}

export function supplementary(block: Block) {
  return !!block.outside || /^(?:references|references and notes|notes and references|further reading|external links|bibliography|see also|related (?:stories|posts|articles)|recommended (?:reading|from medium)|more from .+|footnotes)\s*[.:]?$/i.test(block.section || '')
}

export function selectedBlocks<T extends Block>(blocks: T[], scope: Scope): T[] {
  const selection = scope.passages
  if (selection === 'page') return blocks
  if (selection) {
    const keys = passageKeys(blocks)
    return blocks.filter(b => selection.has(keys.get(b)!))
  }
  const article = blocks.filter(b => !supplementary(b))
  return article.length ? article : blocks
}

// CLI and signed-in API callers address Markdown passages in reading order.
// Reject a missing section rather than silently broadening the request.
export function requestedScope(blocks: Block[], options: {
  sections?: unknown; passageNumbers?: unknown; count?: unknown
}): Scope {
  const { sections, passageNumbers, count } = options
  if (count !== undefined && (typeof count !== 'number' || !Number.isInteger(count) || count < 1 || count > 25))
    throw new Error('Choose between 1 and 25 questions.')
  if (sections === undefined && passageNumbers === undefined) return { count }
  const names = new Set<string>()
  if (sections !== undefined) {
    const headings = new Set(blocks.map(b => b.section?.toLowerCase()))
    if (!Array.isArray(sections) || !sections.length || sections.some(s =>
      typeof s !== 'string' || !s.trim() || !headings.has(s.trim().toLowerCase())))
      throw new Error('Choose existing Markdown section headings.')
    for (const name of sections) names.add(name.trim().toLowerCase())
  }
  const keys = passageKeys(blocks)
  const passages = new Set(blocks.filter(b => b.section && names.has(b.section.toLowerCase())).map(b => keys.get(b)!))
  if (passageNumbers !== undefined) {
    if (!Array.isArray(passageNumbers) || !passageNumbers.length || passageNumbers.some(n =>
      !Number.isInteger(n) || n < 1 || n > blocks.length))
      throw new Error('Choose passage numbers from 1 to ' + blocks.length + '.')
    for (const n of passageNumbers) passages.add(keys.get(blocks[n - 1])!)
  }
  return { count, passages }
}

export function questionCount(blocks: Block[], count?: number) {
  if (Number.isInteger(count)) return Math.min(25, Math.max(1, count!))
  const length = blocks.reduce((sum, b) => sum + b.text.length, 0)
  const sections = new Set(blocks.map(b => b.section || '')).size
  const target = Math.max(3, Math.ceil(length / 2400), sections)
  return Math.min(12, target, Math.max(blocks.length, Math.ceil(length / 400)))
}

// Plain-text articles are often hard-wrapped to fit a fixed column width.
// Keep those soft line breaks inside paragraphs. For line-delimited prose
// without blank separators, break at lines ending in sentence punctuation.
export function textParagraphs(text: string) {
  const paragraphs = text.trim().split(/\r?\n[ \t]*\r?\n/u)
  return paragraphs.length > 1 ? paragraphs : text.split(/(?<=[.!?。！？])[ \t]*\r?\n/u)
}

// Long unbroken posts and plain-text exports can have no paragraph markup.
// Keep every part selectable, preferring sentence boundaries to arbitrary cuts.
export function splitPassage(text: string) {
  const result: string[] = []
  while (text.length > 1800) {
    const window = text.slice(0, 1800)
    const end = Math.max(...['. ', '! ', '? ', '。', '？', '！'].map(mark => window.lastIndexOf(mark)))
    const space = window.lastIndexOf(' ')
    let cut = end >= 900 ? end + 1 : space >= 900 ? space : window.length
    if (/[\uD800-\uDBFF]/.test(text[cut - 1])) cut--
    result.push(text.slice(0, cut).trim())
    text = text.slice(cut).trimStart()
  }
  if (text) result.push(text)
  return result
}

export function sourceBlocks<T extends Block>(block: T): T[] {
  const parts = splitPassage(block.text)
  return parts.map(text => ({
    ...block, text, hints: block.hints?.filter(t => text.includes(t)),
  }))
}
