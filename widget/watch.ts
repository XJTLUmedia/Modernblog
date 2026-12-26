import { prose } from './passages'

const excluded = 'modern-quiz,modern-quiz-auto,modernblog-toolbar,nav,footer,aside,form,pre,script,style,[data-quiz-ignore]'

export function observePage(refresh: () => void) {
  let debounce: number | undefined
  let last = 0
  const queue = () => {
    if (debounce !== undefined) return
    debounce = window.setTimeout(
      () => {
        debounce = undefined
        last = Date.now()
        refresh()
      },
      Math.max(260, 1000 - (Date.now() - last)),
    )
  }
  const observer = new MutationObserver((records) => {
    for (const entry of records) {
      const el = entry.target instanceof Element ? entry.target : entry.target.parentElement
      if (entry.type === 'attributes' && el && !el.closest('modern-quiz,modern-quiz-auto,modernblog-toolbar')) {
        if (el.matches(prose + ',article,main') || el.querySelector(prose)) {
          queue()
          break
        }
      }
      if (!el || el.closest(excluded)) continue
      if (entry.type === 'characterData' && el.closest(prose + ',article,main,[role=main]')) {
        queue()
        break
      }
      if (
        entry.type === 'childList' &&
        [...entry.addedNodes, ...entry.removedNodes].some(
          (n) =>
            n.nodeType === Node.TEXT_NODE ||
            (n instanceof HTMLElement &&
              !n.matches(excluded) &&
              (n.matches(prose + ',article,main,section') ||
                n.querySelector(prose + ',article,main'))),
        )
      ) {
        queue()
        break
      }
    }
  })
  observer.observe(document.documentElement, {
    subtree: true, childList: true, characterData: true, attributes: true,
    attributeFilter: ['role', 'inert', 'hidden', 'aria-hidden', 'open', 'data-quiz-ignore', 'style', 'class'],
  })
  window.addEventListener('resize', queue)
  window.addEventListener('popstate', queue)
  window.addEventListener('hashchange', queue)
  window.addEventListener('pageshow', queue)
  return () => {
    observer.disconnect()
    clearTimeout(debounce)
    window.removeEventListener('resize', queue)
    window.removeEventListener('popstate', queue)
    window.removeEventListener('hashchange', queue)
    window.removeEventListener('pageshow', queue)
  }
}
