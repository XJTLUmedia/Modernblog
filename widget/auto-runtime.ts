import './reader'
import { html, render, nothing } from 'lit'
import { detectArticle, type Article } from './detect'
import { generateQuiz } from './generate'
import { label } from './identity'
import type { Quiz } from './model'

function saveDraft(quiz: Quiz, source: Article) {
  const passages = source.blocks
    .filter((block) => quiz.questions.some((q) => block.text.includes(q.quote)))
    .map((b) => b.text)
  const download = document.createElement('a')
  download.href = URL.createObjectURL(
    new Blob([JSON.stringify({ draft: quiz, passages }, null, 2)], { type: 'application/json' }),
  )
  download.download = 'modernblog-draft.json'
  download.click()
  setTimeout(() => URL.revokeObjectURL(download.href), 5000)
}

const quiet = 'No article found. Choose a page with several paragraphs, or specify an article selector.'
const attributes = ['data-source', 'data-count', 'data-id', 'data-review', 'data-quiet', 'ephemeral', 'theme']
const mounted = 'data-modernblog-mounted'
const excluded = 'modern-quiz,modern-quiz-auto,nav,footer,aside,form,pre,script,style,[data-quiz-ignore]'

function observePage(refresh: () => void) {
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
      if (!el || el.closest(excluded)) continue
      if (entry.type === 'characterData' && el.closest('p,li,blockquote,article,main,[role=main]')) {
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
              (n.matches('p,li,blockquote,article,main,div,section') ||
                n.querySelector('p,li,blockquote,article,main'))),
        )
      ) {
        queue()
        break
      }
    }
  })
  observer.observe(document.documentElement, { subtree: true, childList: true, characterData: true })
  window.addEventListener('popstate', queue)
  window.addEventListener('hashchange', queue)
  window.addEventListener('pageshow', queue)
  return () => {
    observer.disconnect()
    clearTimeout(debounce)
    window.removeEventListener('popstate', queue)
    window.removeEventListener('hashchange', queue)
    window.removeEventListener('pageshow', queue)
  }
}

class AutoQuiz extends HTMLElement {
  static observedAttributes = attributes
  private panel = this.attachShadow({ mode: 'open' })
  private end?: () => void
  private signature = ''
  private draft?: Quiz
  private refreshing = false
  private source?: Article
  connectedCallback() {
    if (this.hasAttribute(mounted)) return
    this.end = observePage(() => this.refresh())
    queueMicrotask(() => this.refresh())
  }
  disconnectedCallback() {
    this.end?.()
    this.end = undefined
  }
  attributeChangedCallback() {
    if (this.isConnected) this.refresh()
  }
  refresh(article?: Article) {
    if (!this.isConnected || this.refreshing) return
    this.refreshing = true
    try {
      const current = article || detectArticle(this.dataset.source)
      if (!current) throw new Error(quiet)
      const identity =
        location.origin +
        location.pathname +
        '|' +
        (current.root.querySelector('h1')?.innerText || document.querySelector('h1')?.innerText || '')
      const id = this.dataset.id || 'page-' + label(identity)
      const count = Number(this.dataset.count) || 3
      const signature = JSON.stringify([id, count, current.blocks.map((b) => [b.text, b.hints])])
      if (this.signature !== signature || !this.draft) {
        this.draft = generateQuiz(current.blocks, { id, count, title: 'From this article' })
        this.signature = signature
      }
      this.source = current
      this.show()
    } catch (e) {
      this.draft = undefined
      this.source = undefined
      this.show(e instanceof Error ? e.message : quiet)
    } finally {
      this.refreshing = false
    }
  }
  private show(error = '') {
    const draft = this.draft
    const reader = draft
      ? html`<modern-quiz
          .passageNodes=${this.source!.blocks.map((b) => b.node)}
          ?ephemeral=${this.hasAttribute('ephemeral')}
          theme=${this.getAttribute('theme') || nothing}
          data-quiz=${JSON.stringify(draft)}
        ></modern-quiz>`
      : nothing
    const extension = this.hasAttribute('data-toolbar')
    const empty = !draft && this.hasAttribute('data-quiet') && !extension
    render(
      html`
        <style>
          :host {
            display: block;
            min-width: 0;
            scroll-margin-block: 6rem;
            text-align: start;
          }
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
        </style>
        ${
          empty
            ? nothing
            : html`<div class="panel">
                ${draft ? reader : html`<p role="status">${error}</p>`}
                <div class="meta">
                  ${draft ? html`<span>Generated on this device · Check the source after answering</span>` : nothing}
                  ${draft && this.hasAttribute('data-review') ? html`<button @click=${() => saveDraft(draft, this.source!)}>Save draft with source passages</button>` : nothing}
                  ${!draft ? html`<button @click=${() => this.refresh()}>Try again</button>` : nothing}
                  ${extension ? html`<button @click=${() => this.remove()}>Close quiz</button>` : nothing}
                </div>
              </div>`
        }
      `,
      this.panel,
    )
  }
}
if (!customElements.get('modern-quiz-auto')) customElements.define('modern-quiz-auto', AutoQuiz)

// A deferred script needs no placeholder. Do nothing on indexes and non-article pages.
export function install(script: HTMLScriptElement | null, toolbar = false) {
  if (toolbar) {
    const previous = document.querySelector<HTMLElement>('modern-quiz-auto,modern-quiz')
    if (previous) {
      previous.scrollIntoView({ block: 'center' })
      return
    }
  }
  const el = document.createElement('modern-quiz-auto') as AutoQuiz
  el.setAttribute(mounted, '')
  if (toolbar) {
    el.setAttribute('data-toolbar', '')
    el.setAttribute('data-review', '')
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
      if (toolbar) {
        document.body.append(el)
        el.refresh()
        el.scrollIntoView({ block: 'center' })
      }
      return
    }
    if (!el.isConnected || !source.root.contains(el)) {
      if (source.root === document.body) {
        const last = source.blocks[source.blocks.length - 1].node
        const after = last.closest('ol,ul,blockquote') || last
        after.after(el)
      } else source.root.append(el)
    }
    el.refresh(source)
    if (toolbar) requestAnimationFrame(() => el.scrollIntoView({ block: 'center' }))
  }
  refresh()
  if (!toolbar) observePage(refresh)
}
