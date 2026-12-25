import { Readability } from '@mozilla/readability'
import { normalize } from './model'
import type { Block } from './generate'

export type Passage = Block & { node: HTMLElement }
export type Article = { root: HTMLElement; blocks: Passage[] }
const exclude = [
  'nav',
  'aside',
  'footer',
  'header',
  'menu',
  'form',
  'dialog',
  'pre',
  'table',
  'noscript',
  'script',
  'template',
  'style',
  'modern-quiz',
  'modern-quiz-auto',
  '[hidden]',
  '[inert]',
  '[aria-hidden="true"]',
  '[data-quiz-ignore]',
  '[contenteditable]:not([contenteditable="false"])',
  '[role="navigation"]',
  '[role="banner"]',
  '[role="dialog"]',
  '[role="contentinfo"]',
  '[role="complementary"]',
  '[role="button"]',
  '[role="menu"]',
  '[role="textbox"]',
  '.comments',
  '#comments',
  '.comment',
  '.comment-thread',
  '.comment-list',
  '.disqus_thread',
  '#disqus_thread',
  '.related',
  '.related-posts',
  '.sidebar',
  '.footnotes',
  '.toc',
  '.ad',
  '.ads',
  '.advertisement',
  '.newsletter',
  '.cookie-banner',
  '.byline',
  '.post-meta',
  '.social-share',
  '.pagination',
  '.breadcrumb',
  '.breadcrumbs',
  '[itemprop="comment"]',
  '[data-modernblog-message]',
].join(',')
const prose = 'p,li,blockquote,div'
const primary =
  'article,[itemprop="articleBody"],.post-content,.entry-content,.article-body,.markdown-body,.theme-doc-markdown'
const container = 'main,[role="main"],#content,.content'

function visible(node: HTMLElement) {
  if (!node.isConnected || !node.getClientRects().length || node.closest(exclude)) return false
  if (
    typeof node.checkVisibility === 'function' &&
    !node.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })
  )
    return false
  const computed = getComputedStyle(node)
  return computed.visibility === 'visible' && computed.display !== 'none' && computed.opacity !== '0'
}

function collect(root: HTMLElement): Passage[] {
  const blocks: Passage[] = []
  let total = 0
  let examined = 0
  for (const node of root.querySelectorAll<HTMLElement>(prose)) {
    if (++examined > 5000 || blocks.length >= 500 || total >= 180000) break
    if (
      node.childElementCount > 60 ||
      !node.childNodes.length ||
      node.closest(exclude) ||
      node.querySelector(
        'div,p,li,blockquote,section,article,ul,ol,figure,form,textarea,select,button,input,iframe,canvas,video,h1,h2,h3,h4,h5,h6,svg,' +
          exclude,
      )
    )
      continue
    const raw = node.textContent || ''
    if (raw.length < 25 || raw.length > 6500 || !visible(node)) continue
    const text = normalize(node.innerText)
    if (text.length < 25 || text.length > 6000) continue
    let links = 0
    for (const a of node.querySelectorAll('a')) links += a.textContent?.length || 0
    if (links > text.length * 0.5) continue
    const hints = Array.from(node.querySelectorAll<HTMLElement>('code,strong,b,dfn,abbr,kbd,em,mark'))
      .map((e) => normalize(e.innerText))
      .filter((t) => t.length >= 2 && t.length <= 54 && text.includes(t))
      .slice(0, 20)
    blocks.push({ node, text, hints })
    total += text.length
  }
  return blocks
}

// Readability can change its input DOM. Build a detached, text-only copy with no URL,
// media, script, form values or custom elements and keep the original nodes for navigation.
function inferBody(blocks: Passage[]) {
  const doc = document.implementation.createHTMLDocument('Article')
  const groups = new Map<Element, HTMLElement>()
  for (const [i, block] of blocks.entries()) {
    const parent = block.node.parentElement!
    let group = groups.get(parent)
    if (!group) {
      group = doc.createElement('div')
      groups.set(parent, group)
      doc.body.append(group)
    }
    const p = doc.createElement('p')
    p.dataset.passage = String(i)
    p.textContent = block.text
    group.append(p)
  }
  const parsed = new Readability<Element>(doc, {
    serializer: (node) => node as Element,
    charThreshold: 140,
    disableJSONLD: true,
    maxElemsToParse: 1500,
  }).parse()
  const keep = new Set(
    Array.from(parsed?.content?.querySelectorAll<HTMLElement>('[data-passage]') || [], (n) =>
      Number(n.dataset.passage),
    ),
  )
  const kept = blocks.filter((_, i) => keep.has(i))
  if (kept.length < 2) return null
  let root = kept[0].node.parentElement
  while (root && !kept.every((b) => root!.contains(b.node))) root = root.parentElement
  return root ? { root, blocks: kept } : null
}

export function detectArticle(selector?: string): Article | null {
  if (!document.body) return null
  if (selector) {
    let root: HTMLElement | null
    try {
      root = document.querySelector<HTMLElement>(selector)
    } catch {
      throw new Error('The article selector is invalid.')
    }
    if (!root || root.closest(exclude)) return null
    const blocks = collect(root)
    return blocks.length ? { root, blocks } : null
  }
  const nodes = collect(document.body)
  for (const selector of [primary, container]) {
    const groups = new Map<HTMLElement, Passage[]>()
    for (const block of nodes) {
      const root = block.node.closest<HTMLElement>(selector)
      if (!root) continue
      const group = groups.get(root) || []
      group.push(block)
      groups.set(root, group)
    }
    const ranked = Array.from(groups, ([root, blocks]) => ({
      root,
      blocks,
      size: blocks.reduce((n, b) => n + b.text.length, 0),
    }))
      .filter((x) => x.size >= 100)
      .sort((a, b) => b.size - a.size)
    if (!ranked.length) continue
    // A feed of similar-sized stories is not a single article.
    if (ranked.length > 1 && ranked[1].size > ranked[0].size * 0.55) return null
    return ranked[0]
  }
  return nodes.length >= 2 ? inferBody(nodes) : null
}
