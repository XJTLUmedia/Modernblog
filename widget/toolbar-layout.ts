// The article stays in its original document, including its signed-in state.
// Keep the study panel outside the application's root so replacing the article
// after login or navigation does not remove the panel or its observer.
export function dockToolbar(host: HTMLElement, passages: () => HTMLElement[]) {
  const root = document.documentElement
  const original = new Map<string, { value: string; priority: string; applied: string }>()
  function reserve(property: string, value: string) {
    const current = root.style.getPropertyValue(property)
    const prev = original.get(property)
    if (prev && current === prev.applied && value === prev.applied) return
    if (!prev || current !== prev.applied) {
      original.set(property, { value: current, priority: root.style.getPropertyPriority(property), applied: value })
    }
    root.style.setProperty(property, value, 'important')
    original.get(property)!.applied = root.style.getPropertyValue(property)
  }
  function release(property: string) {
    const prev = original.get(property)
    if (!prev) return
    if (root.style.getPropertyValue(property) === prev.applied) {
      if (prev.value) root.style.setProperty(property, prev.value, prev.priority)
      else root.style.removeProperty(property)
    }
    original.delete(property)
  }
  function arrange() {
    const collapsed = host.hasAttribute('data-collapsed')
    const beside = innerWidth >= 820 && !collapsed
    host.toggleAttribute('data-beside', beside)
    if (beside) {
      release('padding-bottom')
      release('scroll-padding-bottom')
      let width = Math.min(490, Math.max(345, Math.round(innerWidth * 0.35)))
      host.style.setProperty('--mb-width', width + 'px')
      reserve('margin-left', width + 'px')
      reserve('width', 'auto')
      // Many article sites keep fixed sidebars even as their reading column
      // shrinks. Fit the dock to the original passages without zooming the page.
      const overflow = root.scrollWidth - innerWidth
      if (overflow > 0) {
        width = Math.max(345, width - overflow - 8)
        host.style.setProperty('--mb-width', width + 'px')
        reserve('margin-left', width + 'px')
      }
      const nodes = passages()
      const bounds = () => nodes.map(n => n.getBoundingClientRect()).filter(b => b.width > 0)
      const left = Math.min(width, ...bounds().map(b => b.left + scrollX))
      if (left < width - 1) {
        // A centered column sized in viewport units moves by half the margin.
        const shift = Math.ceil((width - left) * 2) + 4
        if (innerWidth - width - shift >= 420) reserve('margin-left', width + shift + 'px')
      }
      if (bounds().every(b => b.left + scrollX >= width - 1 && b.right + scrollX <= innerWidth + 1)) return
      host.removeAttribute('data-beside')
    }
    release('margin-left')
    release('width')
    if (collapsed) {
      release('padding-bottom')
      release('scroll-padding-bottom')
    } else {
      // Keep the last paragraph and highlighted sources above the bottom panel.
      reserve('scroll-padding-bottom', '49vh')
      reserve('padding-bottom', '49vh')
    }
  }
  let frame = 0
  function fit() {
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(arrange)
  }
  const changes = new MutationObserver(fit)
  changes.observe(host, { attributes: true, attributeFilter: ['data-collapsed'] })
  window.addEventListener('resize', fit)
  window.addEventListener('load', fit)
  arrange()
  return {
    fit,
    destroy() {
      changes.disconnect()
      cancelAnimationFrame(frame)
      window.removeEventListener('resize', fit)
      window.removeEventListener('load', fit)
      for (const name of original.keys()) release(name)
    },
  }
}

export const toolbarStyle = `
  :host([data-toolbar]) {
    all: initial !important;
    display: block !important;
    position: fixed !important;
    z-index: 2147483646 !important;
    inset: auto 0 0 0 !important;
    height: auto !important;
    max-height: 49vh !important;
    width: auto !important;
    overflow: auto !important;
    overscroll-behavior: contain !important;
    color-scheme: light !important;
    color: #302a48 !important;
    background: #f7f5ff !important;
    box-shadow: 0 0 0 1px #dcd3f0, 4px 0 24px #26105815 !important;
    box-sizing: border-box !important;
    scrollbar-gutter: stable !important;
    scroll-padding-top: 68px !important;
  }
  :host([data-toolbar][data-beside]) {
    inset: 0 auto 0 0 !important;
    width: var(--mb-width, 380px) !important;
    max-height: none !important;
  }
  :host([data-toolbar][data-collapsed]) {
    inset: auto auto 14px 14px !important;
    border-radius: 14px !important;
    max-width: calc(100vw - 28px) !important;
    scrollbar-gutter: auto !important;
  }
  :host([data-toolbar]) .panel {
    margin: 0 auto;
    padding: 14px;
    box-sizing: border-box;
  }
  :host([data-collapsed]) .panel { display: none; }
  .tools {
    position: sticky;
    top: 0;
    z-index: 1;
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
    background: #fff;
    border-bottom: 1px solid #e2ddee;
    padding: 11px 12px;
    font: 500 13px/1.45 system-ui,sans-serif;
  }
  .tools strong { font-size: 15px; font-weight: 750; letter-spacing: -.45px; margin-right: auto; }
  .tools strong span { color: #5a32c4; margin-right: 4px; }
  .tools button {
    padding: 6px 8px;
    border-radius: 8px;
    color: #4c2aad;
    background: #f2edff;
    text-decoration: none;
    font-weight: 600;
  }
  .tools button:hover { background: #e4dcfa; }
  .tools button:last-child { font-size: 19px; padding: 1px 9px 4px; }
  .live-state { margin: 1px 2px 12px; color: #53476e; font-size: 13px; line-height: 1.55; }
  .live-state b { font-weight: 650; color: #157150; }
  .panel .meta { text-align: center; }
  .panel .meta button { color: #4c2aad; font-weight: 600; }
`
