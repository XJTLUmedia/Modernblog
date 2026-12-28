import './reader'
import './source-picker'
import { dockToolbar, toolbarStyle } from './toolbar-layout'
import { adoptStyles, css, html, render, nothing, unsafeCSS } from 'lit'
import { html as element, literal } from 'lit/static-html.js'
import { accessNotice, articleHeading, detectArticle, type Article } from './detect'
import { generateSelection } from './generate'
import { selectedBlocks, topicsFor, type Scope } from './source'
import { label } from './identity'
import { observePage } from './watch'
import { saveDraft } from './save-draft'
import type { Quiz } from './model'

declare const __MODERNBLOG_EXTENSION__: boolean

// Keep toolbar registrations separate from an author's later, independently loaded embeds.
const tag = __MODERNBLOG_EXTENSION__ ? 'modernblog-toolbar' : 'modern-quiz-auto'
const readerTag = __MODERNBLOG_EXTENSION__ ? literal`modernblog-practice` : literal`modern-quiz`

const quiet = __MODERNBLOG_EXTENSION__
  ? 'Open an article or sign in to read it. This panel updates as the text appears. After a full page reload, click the extension again.'
  : 'No article found. Choose a page with several paragraphs, or specify an article selector.'
const attributes = ['data-source', 'data-count', 'data-id', 'data-review', 'data-quiet', 'ephemeral', 'theme']
const mounted = 'data-modernblog-mounted'

const panelStyles = css`
  :host {
    display: block;
    min-width: 0;
    scroll-margin-block: 6rem;
    text-align: start;
  }
  :host([data-modernblog-mounted]) { grid-column: 1 / -1; }
  :host([data-modernblog-mounted]) .panel {
    margin: 28px auto;
    max-width: 680px;
  }
  .panel {
    padding: 0;
    width: 100%;
    font:
      400 14px/1.5 system-ui,
      sans-serif;
  }
  .meta {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: 4px 14px;
    margin-top: 12px;
    font-size: 13px;
  }
  .meta label { display: inline-flex; align-items: center; gap: 6px; cursor: pointer; }
  .meta input { accent-color: #5734c7; width: 16px; height: 16px; }
  button {
    font: inherit;
    color: inherit;
    text-decoration: underline;
    text-underline-offset: 3px;
    background: none;
    border: 0;
    padding: 5px 0;
    cursor: pointer;
  }
  p {
    margin: 0;
    padding: 1rem;
    border: 1px solid currentColor;
    border-radius: 12px;
  }
  button:focus-visible {
    outline: 2px solid currentColor;
    outline-offset: 3px;
  }
  ${unsafeCSS(__MODERNBLOG_EXTENSION__ ? toolbarStyle : '')}
`

class AutoQuiz extends HTMLElement {
  static observedAttributes = attributes
  private panel = this.attachShadow({ mode: 'open' })
  private end?: () => void
  private dock?: ReturnType<typeof dockToolbar>
  private signature = ''
  private draft?: Quiz
  private refreshing = false
  private source?: Article
  private scope: Scope = {}
  private includeText = false
  private note = ''
  private problem = ''
  private update = ''
  constructor() {
    super()
    adoptStyles(this.panel, [panelStyles])
  }
  connectedCallback() {
    const toolbar = __MODERNBLOG_EXTENSION__ && this.hasAttribute('data-toolbar')
    if (this.hasAttribute(mounted) && !toolbar) return
    if (toolbar) this.dock = dockToolbar(this, () => this.source?.blocks
      .filter(b => this.draft?.questions.some(q => b.text.includes(q.quote)))
      .map(b => b.node) || [])
    const unwatch = observePage(() => this.refresh())
    this.end = () => { unwatch(); this.dock?.destroy(); this.dock = undefined }
    queueMicrotask(() => this.refresh())
  }
  disconnectedCallback() {
    this.end?.()
    this.end = undefined
  }
  attributeChangedCallback(name: string) {
    if (name === 'data-source' || name === 'data-count' || name === 'data-id') {
      this.scope = { count: Number(this.dataset.count) || undefined }
      this.includeText = false
    }
    if (this.isConnected) this.refresh()
  }
  refresh(article?: Article, manual = false) {
    if (!this.isConnected || this.refreshing) return
    this.refreshing = true
    this.note = ''
    try {
      this.source = undefined
      const current = article || detectArticle(this.dataset.source, this.hasAttribute('data-toolbar'))
      if (!current) throw new Error(accessNotice() || quiet)
      this.source = current
      const heading = articleHeading(current)
      // Site storage is already scoped to the origin. The toolbar needs no browsing URL.
      const id = __MODERNBLOG_EXTENSION__
        ? 'article-' + label(heading + '|' + (selectedBlocks(current.blocks, this.scope)[0]?.text || ''))
        : this.dataset.id || 'page-' + label(location.origin + location.pathname + '|' + heading)
      const signature = JSON.stringify([id, this.scope.count, this.scope.detailsOnly, current.blocks.map(b =>
        [b.text, b.hints, b.section, b.outside])])
      const changed = !!this.signature && this.signature !== signature
      if (this.signature !== signature || !this.draft) {
        if (changed) this.includeText = false
        this.draft = generateSelection(current.blocks, this.scope, id, 'From this article')
        this.signature = signature
        this.dock?.fit()
      }
      if (__MODERNBLOG_EXTENSION__ && (changed || manual || this.problem)) {
        this.update = changed || this.problem ? 'Article updated. Questions refreshed.' : 'The quiz matches the current article.'
      }
      this.show()
    } catch (e) {
      this.draft = undefined
      this.update = ''
      this.show(e instanceof Error ? e.message : quiet)
    } finally {
      this.refreshing = false
    }
  }
  private downloadDraft() {
    const before = this.signature
    this.refresh()
    if (!this.source || !this.draft) return
    if (before !== this.signature) {
      this.note = 'The article changed. Review the updated questions before saving again.'
      this.show()
      return
    }
    saveDraft(this.draft, selectedBlocks(this.source.blocks, this.scope), this.includeText)
  }
  private applyScope = (scope: Scope) => {
    this.scope = scope
    this.signature = ''
    this.includeText = false
    this.update = ''
    this.refresh()
    this.dispatchEvent(new CustomEvent('modernblog-selection', { bubbles: true, composed: true }))
    return !!this.draft
  }
  private show(error = '') {
    this.problem = error
    const draft = this.draft
    const reader = draft
      ? element`<${readerTag}
          .passageNodes=${this.source!.blocks.map((b) => b.node)}
          .topics=${topicsFor(draft, this.source!.blocks)}
          .refreshSource=${() => this.refresh()}
          ?ephemeral=${this.hasAttribute('ephemeral')}
          theme=${this.getAttribute('theme') || nothing}
          data-quiz=${JSON.stringify(draft)}
        ></${readerTag}>`
      : nothing
    const extension = this.hasAttribute('data-toolbar')
    const empty = !draft && this.hasAttribute('data-quiet') && !extension && !this.scope.passages && !this.scope.detailsOnly && !this.signature
    render(
      html`

        ${extension ? html`
          <div class="tools" role="group" aria-label="Article quiz controls">
            <strong><span aria-hidden="true">✦</span>ModernBlog</strong>
            <button type="button" @click=${() => this.refresh(undefined, true)}>Refresh</button>
            <button type="button" aria-expanded=${String(!this.hasAttribute('data-collapsed'))}
              @click=${() => { this.toggleAttribute('data-collapsed'); this.show(this.problem) }}>
              ${this.hasAttribute('data-collapsed') ? 'Show quiz' : 'Hide quiz'}
            </button>
            <button type="button" title="Close quiz" aria-label="Close quiz" @click=${() => this.remove()}>×</button>
          </div>` : nothing}
        ${
          empty
            ? nothing
            : html`<div class="panel">
                ${extension ? html`<div class="live-state" role="status">
                  ${draft ? html`<b>Live</b> · ${this.source!.blocks.length} visible passages` : 'Watching for article text'}
                  ${this.update ? html`<div>${this.update}</div>` : nothing}
                </div>` : nothing}
                ${this.source ? html`<modernblog-sources
                  .blocks=${this.source.blocks} .quiz=${draft} .scope=${this.scope} .applyScope=${this.applyScope}
                ></modernblog-sources>` : nothing}
                ${draft ? reader : html`<p role="status">${error}</p>`}
                <div class="meta">
                  ${draft ? html`<span>${extension
                    ? 'Generated on this device · This site can read saved progress'
                    : 'Generated on this device · Check the source after answering'}</span>` : nothing}
                  ${this.note ? html`<span role="status">${this.note}</span>` : nothing}
                  ${draft && this.hasAttribute('data-review') ? html`
                    <button @click=${() => this.downloadDraft()}>Save draft with source passages</button>
                    <label><input type="checkbox" .checked=${this.includeText}
                      @change=${(e: Event) => { this.includeText = (e.target as HTMLInputElement).checked }}>
                      Include all selected text in the draft</label>` : nothing}
                  ${!draft && !extension ? html`<button @click=${() => this.refresh()}>Try again</button>` : nothing}
                </div>
              </div>`
        }
      `,
      this.panel,
    )
  }
}
if (!customElements.get(tag)) customElements.define(tag, AutoQuiz)

// A grid or display:contents root can put an appended child in a gutter.
// Prefer the visible reading column containing most of this article’s prose.
function readingColumn({ root, blocks }: Article) {
  if (!/^(?:contents|(?:inline-)?(?:grid|flex))$/.test(getComputedStyle(root).display)) return root
  const sizes = new Map<HTMLElement, number>()
  for (const { node, text } of blocks) {
    if (!root.contains(node)) continue
    let column = node.parentElement
    while (column && column !== root && column.parentElement !== root) column = column.parentElement
    if (column && column !== root && column.matches('article,main,div,section'))
      sizes.set(column, (sizes.get(column) || 0) + text.length)
  }
  const minimum = Math.min(280, document.documentElement.clientWidth * 0.75)
  for (const [column] of [...sizes].sort((a, b) => b[1] - a[1])) {
    const layout = getComputedStyle(column)
    if (column.getBoundingClientRect().width >= minimum &&
      (layout.display === 'block' || layout.display === 'flow-root' ||
      (layout.display === 'flex' && layout.flexDirection === 'column'))) return column
  }
  return root
}

// A deferred script needs no placeholder. Do nothing on indexes and non-article pages.
export function install(script: HTMLScriptElement | null, toolbar = false) {
  if (toolbar) {
    const previous = document.querySelector<HTMLElement>('modernblog-toolbar,modern-quiz-auto,modern-quiz')
    if (previous?.localName === 'modernblog-toolbar' && typeof (previous as AutoQuiz).refresh === 'function') {
      previous.removeAttribute('data-collapsed')
      ;(previous as AutoQuiz).refresh(undefined, true)
      return
    }
    if (previous && previous.getClientRects().length) {
      previous.scrollIntoView({ block: 'center' })
      return
    }
  }
  const el = document.createElement(tag) as AutoQuiz
  el.setAttribute(mounted, '')
  if (toolbar) {
    el.setAttribute('data-toolbar', '')
    el.setAttribute('data-review', '')
    el.setAttribute('theme', 'light')
    document.documentElement.append(el)
    return
  } else {
    el.setAttribute('data-quiet', '')
    for (const key of attributes)
      if (script?.hasAttribute(key)) el.setAttribute(key, script.getAttribute(key)!)
  }
  const refresh = () => {
    const existing = document.querySelector('modern-quiz-auto:not([' + mounted + ']),modern-quiz')
    if (existing || (document.querySelector('modern-quiz-auto[' + mounted + ']') && !el.isConnected)) {
      el.remove()
      return
    }
    let source: Article | null = null
    try {
      source = detectArticle(el.dataset.source)
    } catch {
      /* Invalid selectors must not break the host. */
    }
    if (!source) {
      el.remove()
      return
    }
    if (!el.isConnected || !source.root.contains(el)) {
      if (source.root === document.body) {
        const last = source.blocks[source.blocks.length - 1].node
        const after = last.closest('ol,ul,blockquote') || last
        if (after === document.body) after.append(el)
        else after.after(el)
      } else readingColumn(source).append(el)
    }
    el.refresh(source)
  }
  refresh()
  observePage(refresh)
}
