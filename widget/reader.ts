import { html, LitElement, nothing, type PropertyValues } from 'lit'
import { keyed } from 'lit/directives/keyed.js'
import { parseQuiz, sizeLimit, type Question, type Quiz } from './model'
import { findPassages } from './passages'
import { Progress } from './progress'
import { styles } from './reader-style'

// esbuild removes the hosted-quiz loader entirely from the toolbar package.
declare const __MODERNBLOG_EXTENSION__: boolean

async function download(src: string, signal: AbortSignal) {
  const url = new URL(src, document.baseURI)
  if (!['https:', 'http:'].includes(url.protocol)) throw new Error('Use an HTTP or HTTPS quiz URL.')
  const response = await fetch(url, { credentials: 'omit', referrerPolicy: 'no-referrer', signal })
  if (!response.ok || !response.body)
    throw new Error('Could not load this quiz. Check its URL and access settings.')
  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let size = 0
  let text = ''
  try {
    while (true) {
      const { value, done } = await reader.read()
      if (done) return text + decoder.decode()
      size += value.byteLength
      if (size > sizeLimit) throw new Error('Quiz exceeds 512 KiB.')
      text += decoder.decode(value, { stream: true })
    }
  } finally {
    await reader.cancel()
  }
}

export class ModernQuiz extends LitElement {
  static styles = styles
  static properties = {
    src: { type: String },
    data: { attribute: 'data-quiz' },
    ephemeral: { type: Boolean },
  }
  declare src?: string
  declare data?: string
  declare ephemeral: boolean
  passageNodes?: HTMLElement[]
  refreshSource?: () => void
  verifySource?: (quote: string, reveal: boolean) => Promise<boolean>
  onReturn?: () => void
  private quiz?: Quiz
  private progress!: Progress
  private request?: AbortController
  private error = ''
  private queue: Question[] = []
  private index = 0
  private score = 0
  private choice = -1
  private checked = false
  private pending = false
  private stale = false
  private reviewOnly = false
  private finding = ''
  private confirmReset = false
  private timer?: number
  private highlight?: Animation
  private syncProgress = (event: Event) => {
    if (!this.quiz || !this.progress.sync(event instanceof StorageEvent ? event : undefined)) return
    clearTimeout(this.timer)
    this.timer = undefined
    if (this.reviewOnly && !this.progress.count) this.begin(this.quiz.questions, false)
    else this.requestUpdate()
  }

  connectedCallback() {
    super.connectedCallback()
    window.addEventListener('storage', this.syncProgress)
    window.addEventListener('pageshow', this.syncProgress)
    if (this.hasUpdated) void this.load()
  }
  disconnectedCallback() {
    super.disconnectedCallback()
    window.removeEventListener('storage', this.syncProgress)
    window.removeEventListener('pageshow', this.syncProgress)
    this.request?.abort()
    this.highlight?.cancel()
    clearTimeout(this.timer)
    this.timer = undefined
  }
  protected updated(changed: PropertyValues) {
    if (changed.has('src') || changed.has('data') || changed.has('ephemeral') || !this.request)
      void this.load()
  }
  private async load() {
    this.request?.abort()
    const request = (this.request = new AbortController())
    this.highlight?.cancel()
    this.quiz = undefined
    this.error = ''
    clearTimeout(this.timer)
    this.timer = undefined
    this.requestUpdate()
    const timeout = window.setTimeout(() => request.abort(), 15000)
    try {
      if (!!this.src === !!this.data) throw new Error('Supply either src or data-quiz.')
      if (__MODERNBLOG_EXTENSION__ && !this.data) throw new Error('Open an article to generate a quiz.')
      const input = __MODERNBLOG_EXTENSION__ ? this.data! : this.data || (await download(this.src!, request.signal))
      if (request !== this.request || !this.isConnected) return
      const quiz = parseQuiz(input)
      this.progress = new Progress(quiz, !this.ephemeral)
      this.quiz = quiz
      this.begin(this.progress.count ? [] : quiz.questions, false)
    } catch (error) {
      if (request !== this.request || !this.isConnected) return
      this.error = request.signal.aborted
        ? 'The quiz took too long to load.'
        : error instanceof TypeError
          ? 'Quiz unavailable. Check the URL, network and CORS settings.'
          : (error as Error).message
      this.requestUpdate()
    } finally {
      clearTimeout(timeout)
    }
  }
  private async focusOn(selector: string) {
    await this.updateComplete
    const target = this.renderRoot.querySelector<HTMLElement>(selector)
    target?.focus({ preventScroll: true })
    if (
      target &&
      (target.getBoundingClientRect().top < 0 || target.getBoundingClientRect().bottom > innerHeight)
    )
      target.scrollIntoView({ block: 'center' })
  }
  private begin(items: Question[], focus = true) {
    this.queue = items
    this.index = this.score = 0
    this.reviewOnly = !items.length
    this.confirmReset = false
    this.advanceState()
    if (focus) void this.focusOn('h2')
  }
  private advanceState() {
    this.choice = -1
    this.checked = false
    this.pending = false
    this.stale = false
    this.finding = ''
    this.highlight?.cancel()
    clearTimeout(this.timer)
    this.timer = undefined
    this.requestUpdate()
  }
  private async check() {
    const q = this.queue[this.index]
    if (this.pending || this.checked || this.choice < 0 || !q) return
    if ((this.passageNodes || this.hasAttribute('data-source')) &&
        findPassages(this, q.quote, this.passageNodes).length !== 1) {
      this.stale = true
      this.requestUpdate()
      void this.focusOn('[role="alert"]')
      return
    }
    const progress = this.progress
    const correct = this.choice === q.answer
    this.pending = true
    this.requestUpdate()
    if (this.verifySource) {
      const valid = await this.verifySource(q.quote, false)
      if (this.progress !== progress || !this.isConnected || q !== this.queue[this.index]) return
      if (!valid) {
        this.pending = false
        this.stale = true
        this.requestUpdate()
        void this.focusOn('[role="alert"]')
        return
      }
    }
    await progress.record(q, correct)
    if (this.progress !== progress || !this.isConnected || !this.quiz) return
    this.pending = false
    this.checked = true
    if (correct) this.score++
    this.requestUpdate()
    void this.focusOn('.feedback')
  }
  private next() {
    if (!this.checked || this.pending) return
    this.index++
    this.advanceState()
    void this.focusOn('h2')
  }
  private async findSource(quote: string) {
    if (this.verifySource) {
      const question = this.queue[this.index]
      const found = await this.verifySource(quote, true)
      if (question !== this.queue[this.index] || !this.isConnected) return
      this.finding = found ? 'found' : 'The original passage has changed. Refresh the article quiz.'
      this.requestUpdate()
      if (found) void this.focusOn('.back')
      return
    }
    const matches = findPassages(this, quote, this.passageNodes)
    if (matches.length !== 1) {
      this.finding = matches.length
        ? 'There are several matches. Check the quote above.'
        : 'This passage is missing from the visible page. Check the quote above.'
      this.requestUpdate()
      return
    }
    this.finding = 'found'
    this.requestUpdate()
    const passage = matches[0]
    passage.scrollIntoView({ block: 'center', behavior: 'instant' })
    this.highlight?.cancel()
    this.highlight = passage.animate?.(
      [{ backgroundColor: '#ffe28399' }, { backgroundColor: '#ffe28399' }],
      8000,
    )
    void this.focusOn('.back')
  }

  private session() {
    if (this.pending) return html`<p role="status">Clearing progress…</p>`
    const all = this.quiz!.questions
    const missed = all.filter((q) => this.progress.missed(q))
    const unseen = all.filter((q) => !this.progress.seen(q))
    const due = all.filter((q) => this.progress.due(q))
    const next = this.progress.next
    if (next && !due.length && !this.timer) {
      this.timer = window.setTimeout(
        () => {
          this.timer = undefined
          this.requestUpdate()
        },
        Math.min(2147483647, Math.max(200, next.valueOf() - Date.now() + 50)),
      )
    }
    return html`
      <h2 tabindex="-1">
        ${this.reviewOnly ? 'Welcome back' : this.score + ' of ' + this.queue.length + ' correct this round'}
      </h2>
      <p>${this.progress.count} of ${all.length} practiced · ${missed.length} missed</p>
      ${
        next
          ? html`<p class="small">
              ${
                due.length
                  ? 'You have questions due for review.'
                  : 'Next review on this device · ' +
                    next.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
              }
            </p>`
          : nothing
      }
      <div class="buttons">
        ${unseen.length ? html`<button @click=${() => this.begin(unseen)}>Continue (${unseen.length})</button>` : nothing}
        ${due.length ? html`<button @click=${() => this.begin(due)}>Review due (${due.length})</button>` : nothing}
        ${
          missed.length && (missed.length !== due.length || missed.some((q) => !due.includes(q)))
            ? html`<button @click=${() => this.begin(missed)}>Retry missed (${missed.length})</button>`
            : nothing
        }
        <button class="outline" @click=${() => this.begin(all)}>Practice all</button>
      </div>
      ${
        this.confirmReset
          ? html`<div class="buttons">
              <span>Clear this quiz’s review history?</span>
              <button
                class="link"
                @click=${async () => {
                  if (this.pending) return
                  this.pending = true
                  this.requestUpdate()
                  const progress = this.progress
                  await progress.clear()
                  if (this.progress === progress && this.quiz && this.isConnected) this.begin(all)
                }}
              >
                Yes, clear
              </button>
              <button
                class="link"
                @click=${() => {
                  this.confirmReset = false
                  this.requestUpdate()
                }}
              >
                Cancel
              </button>
            </div>`
          : html`<button
              class="link reset"
              @click=${() => {
                this.confirmReset = true
                this.requestUpdate()
              }}
            >
              Reset progress
            </button>`
      }
    `
  }

  private question(q: Question) {
    if (this.stale) return html`
      <p tabindex="-1" role="alert">The supporting passage changed or is no longer visible. This answer was not graded.</p>
      ${this.refreshSource ? html`<button @click=${() => {
        this.stale = false
        this.refreshSource!()
        this.requestUpdate()
      }}>Refresh quiz</button>` : html`<p>Reload the article to check for a newer quiz.</p>`}
    `
    const correct = this.choice === q.answer
    return html`
      <h2 tabindex="-1" id="prompt">${q.prompt}</h2>
      <fieldset aria-labelledby="prompt" ?disabled=${this.checked || this.pending}>
        ${q.choices.map(
          (label, i) => html`
            <label
              class=${
                this.checked && i === q.answer
                  ? 'right'
                  : this.choice === i
                    ? this.checked
                      ? 'wrong'
                      : 'active'
                    : ''
              }
            >
              <input
                type="radio"
                name="answer"
                .checked=${this.choice === i}
                @change=${() => {
                  this.choice = i
                  this.requestUpdate()
                }}
              />
              <span>${label}</span>
              ${
                this.checked && i === q.answer
                  ? html`<strong aria-label="Correct answer">✓</strong>`
                  : this.checked && i === this.choice
                    ? html`<strong aria-label="Your answer">×</strong>`
                    : nothing
              }
            </label>
          `,
        )}
      </fieldset>
      ${
        this.checked
          ? html` <div
                class="feedback"
                tabindex="-1"
                role="group"
                aria-labelledby="result"
                aria-describedby="explanation"
              >
                <strong id="result"
                  >${correct ? 'Correct' : 'Correct answer · ' + q.choices[q.answer]}</strong
                >
                <p id="explanation">${q.explanation}</p>
                <blockquote>${q.quote}</blockquote>
                <button class="link source" @click=${() => this.findSource(q.quote)}>
                  Find in article <span aria-hidden="true">↗</span>
                </button>
                ${
                  this.finding === 'found'
                    ? html`<button
                        class="back"
                        @click=${() => {
                          this.onReturn?.()
                          this.finding = ''
                          this.highlight?.cancel()
                          this.requestUpdate()
                          void this.focusOn('.source')
                        }}
                      >
                        Back to question ↓
                      </button>`
                    : html`<span role="status">${this.finding}</span>`
                }
              </div>
              <button class="primary" @click=${this.next}>
                ${this.index === this.queue.length - 1 ? 'See results' : 'Next question'}
                <span aria-hidden="true">→</span>
              </button>`
          : html`<button class="primary" ?disabled=${this.pending || this.choice === -1} @click=${this.check}>
              Check answer <span aria-hidden="true">→</span>
            </button>`
      }
    `
  }
  protected render() {
    if (this.error)
      return html`<div class="box" role="alert">
        ${this.error} <button class="link" @click=${this.load}>Retry</button>
      </div>`
    if (!this.quiz) return html`<div role="status">Loading quiz…</div>`
    const q = this.queue[this.index]
    return html`<section class="box" aria-label=${this.quiz.title}>
      <header>
        <div>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M12 2c0 6-4 10-10 10 6 0 10 4 10 10 0-6 4-10 10-10-6 0-10-4-10-10Z"
              fill="currentColor"
            /></svg
          >${this.quiz.title}
        </div>
        ${q ? html`<span>${this.index + 1} / ${this.queue.length}</span>` : nothing}
      </header>
      ${
        q
          ? html`<div class="bar" aria-hidden="true">
                ${this.queue.map((_, i) => html`<i class=${i <= this.index ? 'on' : ''}></i>`)}
              </div>
              ${keyed(q.id, this.question(q))}`
          : this.session()
      }
      ${this.progress.resetFailed
        ? html`<p class="small" role="alert">Browser storage is blocked. Clear this site’s data in your browser to remove earlier progress.</p>`
        : !this.progress.persistent && !this.ephemeral ? html`<p class="small">Storage unavailable. Progress lasts for this session.</p>` : nothing}
    </section>`
  }
}
const readerName = __MODERNBLOG_EXTENSION__ ? 'modernblog-practice' : 'modern-quiz'
if (!customElements.get(readerName)) customElements.define(readerName, ModernQuiz)
