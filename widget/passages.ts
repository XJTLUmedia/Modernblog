import { normalize } from './model'

export const exclude = [
  'nav',
  'aside',
  'footer',
  'header',
  'menu',
  'form',
  'dialog',
  'pre',
  'table:not(#hnmain):not(.fatitem):not(.CS_Layout_Table):not([role="presentation"]):not([role="none"])',
  'noscript',
  'script',
  'template',
  'style',
  'modern-quiz',
  'modern-quiz-auto',
  'modernblog-toolbar',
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

export const prose = 'p,li,blockquote,div,dd,section,[role="paragraph"],[data-selectable-paragraph],[itemprop="articleBody"],article > span,main > span'
const nonProse = prose + ',section,article,ul,ol,figure,form,textarea,select,button,input,iframe,canvas,video,h1,h2,h3,h4,h5,h6,svg,' + exclude

// A standalone div can contain a passage. Never count a wrapper and its children twice.
export function isPassage(node: HTMLElement) {
  return node.matches(prose) && !node.querySelector(nonProse) && visible(node)
}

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

// A match must still be part of the currently visible article. A missing or
// ambiguous match must never navigate to a different article or a hidden clone.
export function findPassages(host: HTMLElement, quote: string, nodes?: HTMLElement[]) {
  let candidates = nodes
  if (!candidates) {
    let scope: ParentNode | null
    try {
      scope = host.hasAttribute('data-source')
        ? document.querySelector(host.dataset.source!)
        : host.closest('article') || host.closest('main') || document
    } catch {
      return []
    }
    if (!scope) return []
    candidates = Array.from(scope.querySelectorAll<HTMLElement>(prose))
  }
  const needle = normalize(quote)
  return candidates.filter(el => isPassage(el) && normalize(el.innerText).includes(needle))
}
