import { toRange } from 'dom-anchor-text-position'
import { normalize } from './model'

export type SourceHighlight = { cancel(): void }

// A plain-text document can be one <pre> containing hundreds of passages.
// Match the original whitespace so offsets point into the live DOM, even
// when a sentence wraps over several lines or contains inline formatting.
function quoteRange(node: HTMLElement, quote: string) {
  const raw = node.textContent || ''
  const pattern = normalize(quote).split(' ').map(word =>
    word.replace(/[.*+?^$(){}|[\]\\]/g, '\\$&')).join('\\s+')
  const expression = new RegExp(pattern, 'g')
  const match = expression.exec(raw)
  if (!match || expression.exec(raw)) return
  const range: Range = toRange(node, { start: match.index, end: match.index + match[0].length })
  if (normalize(range.toString()) === normalize(quote) && range.getClientRects().length) return range
}

function center(range: Range, node: HTMLElement) {
  for (let container: HTMLElement | null = node; container && container !== document.documentElement;
    container = container.parentElement) {
    if (container.scrollHeight <= container.clientHeight ||
      !/^(scroll|auto|overlay)$/.test(getComputedStyle(container).overflowY)) continue
    const box = range.getBoundingClientRect()
    const y = container.getBoundingClientRect().top + container.clientHeight / 2
    container.scrollBy({ top: box.top + box.height / 2 - y, behavior: 'instant' })
  }
  const box = range.getBoundingClientRect()
  if (box.top < 0 || box.bottom > innerHeight)
    window.scrollBy({ top: box.top + box.height / 2 - innerHeight / 2, behavior: 'instant' })
}

export function highlightPassage(node: HTMLElement, quote: string): SourceHighlight | undefined {
  node.scrollIntoView({ block: 'center', behavior: 'instant' })
  if (node.getBoundingClientRect().height > innerHeight / 2) {
    try {
      const range = quoteRange(node, quote)
      if (range) {
        center(range, node)
        if (typeof Highlight === 'function' && CSS.highlights) {
          const key = 'modernblog-quote-' + Math.random().toString(36).slice(2)
          const sheet = new CSSStyleSheet()
          sheet.replaceSync('::highlight(' + key + ') { background-color: #ffe283; color: #201733; }')
          const mark = new Highlight(range)
          document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet]
          CSS.highlights.set(key, mark)
          const cancel = () => {
            clearTimeout(timer)
            CSS.highlights.delete(key)
            document.adoptedStyleSheets = document.adoptedStyleSheets.filter(s => s !== sheet)
          }
          const timer = window.setTimeout(cancel, 8000)
          return { cancel }
        }
      }
    } catch {
      // Older browsers and some document types only support paragraph highlights.
    }
  }
  return node.animate?.([{ backgroundColor: '#ffe283ad' }, { backgroundColor: '#ffe283ad' }], 8000)
}
