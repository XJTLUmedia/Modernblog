import { normalize } from './model'
import { sourceBlocks, textParagraphs, type Block } from './source'

export const exclude = [
  'nav',
  'aside',
  'footer',
  'header:not(article header, main header, [role="main"] header)',
  'menu',
  'form',
  'dialog',
  'pre:not(body > pre:first-child)',
  'table:not(#hnmain):not(.fatitem):not(.CS_Layout_Table):not([role="presentation"]):not([role="none"])',
  'noscript',
  'script',
  'button',
  'select',
  'textarea',
  'input',
  'iframe',
  'canvas',
  'svg',
  'video',
  'audio',
  'object',
  'template',
  'style',
  'modern-quiz',
  'modern-quiz-auto',
  'modernblog-toolbar',
  'modernblog-practice',
  'modernblog-sources',
  '[hidden]',
  '[inert]',
  '[aria-hidden="true"]',
  '.sr-only',
  '.visually-hidden',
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
  '.paywall',
  '.paywall-cta',
  '.subscribe-widget',
  '.subscription-widget',
  '.post-footer',
  'shreddit-comment',
  '.comment_text',
  '.comments',
  '#comments',
  '.comment',
  '.comment-thread',
  '.comment-list',
  '.disqus_thread',
  '#disqus_thread',
  '.related',
  '.related-posts',
  '.latest-carousel',
  '.articles-modules article.box',
  '.usa-banner',
  '.modal',
  '.licenseContainer',
  '.sidebar',
  '.footnotes',
  '.mw-references',
  '.reflist',
  'ol.references',
  '[role="doc-bibliography"]',
  '[role="doc-endnotes"]',
  '.toc',
  '.ad',
  '.ads',
  '.advertisement',
  '.newsletter',
  '.cookie-banner',
  '.promo',
  '.promotion',
  '.sponsored',
  '.sponsor',
  'a[rel~="sponsored"]',
  '.partner-courses',
  '#MathJax_Message',
  '.notice-banner',
  '.announcement',
  '[data-ad]',
  '[data-ad-slot]',
  '[role="alert"]',
  '[role="status"]',
  '.byline',
  '.post-meta',
  '.social-share',
  '.pagination',
  '.breadcrumb',
  '.breadcrumbs',
  '[itemprop="comment"]',
  '[data-modernblog-message]',
].join(',')

export const headings = 'h1,h2,h3,h4,h5,h6,[role="heading"]'
export const prose = 'p,li,blockquote,div,dd,dt,section,article,main,figcaption,td,[role="paragraph"],[data-selectable-paragraph],[itemprop="articleBody"],article > span,main > span,body > span,body > pre:first-child'
export type Passage = Block & { node: HTMLElement }

export function visible(node: HTMLElement) {
  if (!node.isConnected || node.closest(exclude) || !node.getClientRects().length) return false
  if (
    typeof node.checkVisibility === 'function' &&
    !node.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })
  )
    return false
  const rect = node.getBoundingClientRect()
  if (rect.width < 2 || rect.height < 2) return false
  for (let part: HTMLElement | null = node; part && part !== document.body; part = part.parentElement) {
    const css = getComputedStyle(part)
    if (css.visibility !== 'visible' || css.display === 'none' || css.opacity === '0' ||
        css.contentVisibility === 'hidden' || /blur\((?!0(?:px)?\))/.test(css.filter)) return false
    if (css.overflowY === 'hidden' || css.overflowY === 'clip') {
      const box = part.getBoundingClientRect()
      if (rect.top < box.top - 2 || rect.bottom > box.bottom + 2) return false
    }
  }
  return true
}

// Use the same block boundaries on the live page and in the detached, sanitized
// HTML importer. Keep text beside nested lists/sections without double-counting
// it in their wrappers. No innerHTML or form values are read.
export function readPassages(root: HTMLElement, live = true, split = true) {
  const blocks: Passage[] = []
  const boundary = prose + ',' + headings + ',br,' + exclude
  let section = ''
  let text = ''
  let linked = 0
  let hints: string[] = []

  function flush(node: HTMLElement) {
    const value = normalize(text)
    if (value.length >= 10 && linked <= value.length / 2 && (!live || visible(node))) {
      const block = { node, text: value, section, hints }
      if (split) blocks.push(...sourceBlocks(block))
      else blocks.push(block)
    }
    text = ''
    linked = 0
    hints = []
  }

  function read(node: HTMLElement, owner: HTMLElement, depth: number, inLink = false) {
    if (depth > 180) return
    for (const child of node.childNodes) {
      if (child.nodeType === Node.TEXT_NODE) {
        if (node.localName === 'pre') {
          for (const paragraph of textParagraphs(child.nodeValue || '')) {
            text += paragraph
            flush(owner)
          }
        } else {
          const content = child.nodeValue || ''
          text += content
          if (inLink) linked += normalize(content).length
        }
        continue
      }
      if (!(child instanceof HTMLElement)) continue
      if (child.matches(exclude)) {
        // Do not concatenate words on opposite sides of an ignored element.
        text += ' '
        continue
      }
      if (child.matches(headings)) {
        flush(owner)
        if (!live || visible(child)) {
          const heading = normalize(live ? child.innerText : child.textContent || '')
          if (heading) section = heading.slice(0, 180)
        }
        continue
      }
      if (child.localName === 'br') {
        flush(owner)
        continue
      }
      const link = inLink || child.localName === 'a'
      if (child.matches(prose)) {
        flush(owner)
        read(child, child, depth + 1, link)
        flush(child)
        continue
      }
      if (live && !visible(child) && getComputedStyle(child).display !== 'contents') continue
      if (child.querySelector(boundary) || child.querySelector('a')) {
        read(child, owner, depth + 1, link)
        continue
      }
      const content = live ? child.innerText : child.textContent || ''
      text += content
      if (link) linked += normalize(content).length
      if (child.matches('code,strong,b,dfn,abbr,kbd,em,mark')) {
        const hint = normalize(content)
        if (hint.length >= 2 && hint.length <= 54) hints.push(hint)
      }
    }
  }
  if (!root.closest(exclude)) {
    read(root, root, 0, !!root.closest('a'))
    flush(root)
  }
  return blocks
}

// A match must still be part of the currently visible article. A missing or
// ambiguous match must never navigate to a different article or a hidden clone.
export function findPassages(host: HTMLElement, quote: string, nodes?: HTMLElement[]) {
  const needle = normalize(quote)
  if (nodes) {
    return [...new Set(nodes)].filter(node => node.isConnected &&
      normalize(node.innerText).includes(needle) &&
      readPassages(node, true, false).some(b => b.node === node && b.text.includes(needle)))
  }
  let scope: HTMLElement | null
  try {
    scope = host.hasAttribute('data-source')
      ? document.querySelector<HTMLElement>(host.dataset.source!)
      : host.closest('article') || host.closest('main') || document.body
  } catch {
    return []
  }
  if (!scope) return []
  return readPassages(scope, true, false).filter(b => b.text.includes(needle)).map(b => b.node)
}
