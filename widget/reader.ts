import { html, LitElement, nothing, type PropertyValues } from 'lit'
import { keyed } from 'lit/directives/keyed.js'
import { parseQuiz, sizeLimit, type Exercise, type Question, type Quiz } from './model'
import { findPassages } from './passages'
import { highlightPassage, type SourceHighlight } from './highlight'
import { Progress } from './progress'
import { styles } from './reader-style'

// esbuild removes the hosted-quiz loader entirely from the toolbar package.
declare const __MODERNBLOG_EXTENSION__: boolean

type Round = 'Quiz' | 'Follow-up quiz' | 'Spaced review'
const percent = (correct: number, total: number) => Math.round(100 * correct / total) + '%'
const dateTime = (date: Date) => date.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })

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
  private round: Round = 'Quiz'
  private outcomes: boolean[] = []
  private exercise?: Exercise
  private recall = false
  private choice = -1
  private checked = false
  private pending = false
  private stale = false
  private finding = ''
  private confirmReset = false
  private timer?: number
  private highlight?: SourceHighlight
  private syncProgress = (event: Event) => {
    if (!this.quiz || !this.progress.sync(event instanceof StorageEvent ? event : undefined)) return
    clearTimeout(this.timer)
    this.timer = undefined
    if (!this.progress.count && !this.queue[this.index]) this.begin(this.quiz.questions, false)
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
  private begin(items: Question[], focus = true, round: Round = 'Quiz') {
    this.queue = items
    this.index = 0
    this.outcomes = []
    this.round = round
    this.confirmReset = false
    this.advanceState()
    if (focus) void this.focusOn('h2')
  }
  private advanceState() {
    // Always grade the original card. Keep the displayed variant fixed while
    // another tab (or the async answer check) updates the schedule.
    const q = this.queue[this.index]
    const retry = this.round === 'Follow-up quiz'
    this.exercise = q?.followUp && retry && !this.progress.usedFollowUp(q) ? q.followUp : q
    this.recall = retry && !q?.followUp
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
    const exercise = this.exercise
    if (this.pending || this.checked || this.choice < 0 || !q || !exercise || this.recall) return
    if ((this.passageNodes || this.hasAttribute('data-source')) &&
        findPassages(this, q.quote, this.passageNodes).length !== 1) {
      this.stale = true
      this.requestUpdate()
      void this.focusOn('[role="alert"]')
      return
    }
    const progress = this.progress
    const correct = this.choice === exercise.answer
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
    await progress.record(q, correct, exercise === q.followUp)
    if (this.progress !== progress || !this.isConnected || !this.quiz || q !== this.queue[this.index]) return
    this.pending = false
    this.checked = true
    this.outcomes.push(correct)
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
    this.highlight?.cancel()
    this.highlight = highlightPassage(matches[0], quote)
    void this.focusOn('.back')
  }

  private get score() {
    return this.outcomes.filter(Boolean).length
  }
  private session() {
    if (this.pending) return html`<p role="status">Clearing progress…</p>`
    const all = this.quiz!.questions
    const missed = all.filter(q => this.progress.missed(q))
    const unseen = all.filter(q => !this.progress.seen(q))
    const now = Date.now()
    const scheduled = all.filter(q => this.progress.seen(q))
      .sort((a, b) => this.progress.dueAt(a)!.valueOf() - this.progress.dueAt(b)!.valueOf())
    const due = scheduled.filter(q => this.progress.dueAt(q)!.valueOf() <= now)
    const next = this.progress.nextAfter(now)
    const first = this.progress.firstScore
    const total = this.outcomes.length
    if (next && !this.timer) {
      this.timer = window.setTimeout(() => {
        this.timer = undefined
        this.requestUpdate()
      }, Math.min(2147483647, Math.max(200, next.valueOf() - now + 50)))
    }
    return html`
      <h2 class="result" tabindex="-1">
        ${total ? html`<span class="grade">${percent(this.score, total)}</span>
          <span>${this.round} score <small>${this.score} of ${total} correct</small></span>` : 'Welcome back'}
      </h2>
      ${first.total && (!total || first.total !== total || this.round !== 'Quiz' || this.score !== first.correct)
        ? html`<p class="baseline">First attempts · ${first.correct} of ${first.total} correct (${percent(first.correct, first.total)})</p>`
        : nothing}
      <p class="summary">${this.progress.count} of ${all.length} practiced · ${missed.length} missed</p>
      ${missed.length ? html`
        <button class="primary follow" @click=${() => this.begin(missed, true, 'Follow-up quiz')}>
          Follow-up quiz (${missed.length}) <span aria-hidden="true">→</span>
        </button>
        <p class="small">Practice just the questions you missed. Your first score stays the same.</p>` : nothing}
      ${scheduled.length ? html`
        <div class="schedule">
          <div class="schedule-title">Spaced review <span>${due.length} due now</span></div>
          ${next ? html`<p class="small">Next review · <time datetime=${next.toISOString()}>${dateTime(next)}</time></p>` : nothing}
          ${due.length ? html`<button class=${missed.length ? 'outline' : ''}
            @click=${() => this.begin(due, true, 'Spaced review')}>Review due (${due.length})</button>` : nothing}
          <details>
            <summary>Review schedule</summary>
            <ol>
              ${scheduled.map(q => {
                const when = this.progress.dueAt(q)!
                const missed = this.progress.missed(q)
                const item = this.progress.usedFollowUp(q) && q.followUp ? q.followUp : q
                return html`<li>
                  <span class=${missed ? 'miss' : 'hit'}>${missed ? 'Missed' : 'Correct'}</span>
                  · <time datetime=${when.toISOString()}>${when.valueOf() <= now ? 'Due now' : dateTime(when)}</time>
                  <div>${item.prompt}</div>
                  ${missed ? html`<div class="correction">Answer · ${item.choices[item.answer]}</div>` : nothing}
                </li>`
              })}
            </ol>
            <p class="small">Each answer updates its own review date. Missed questions return sooner.</p>
          </details>
        </div>` : nothing}
      <div class="buttons">
        ${unseen.length ? html`<button @click=${() => this.begin(unseen)}>Continue (${unseen.length})</button>` : nothing}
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

  private question(card: Question) {
    const q = this.exercise!
    if (this.stale) return html`
      <p tabindex="-1" role="alert">The supporting passage changed or is no longer visible. This answer was not graded.</p>
      ${this.refreshSource ? html`<button @click=${() => {
        this.stale = false
        this.refreshSource!()
        this.requestUpdate()
      }}>Refresh quiz</button>` : html`<p>Reload the article to check for a newer quiz.</p>`}
    `
    if (this.recall) return html`
      <h2 tabindex="-1">${q.prompt}</h2>
      <p class="recall">Try to recall the answer before you look at the choices.</p>
      <button class="primary" @click=${() => {
        this.recall = false
        this.requestUpdate()
        void this.focusOn('input')
      }}>Show choices <span aria-hidden="true">→</span></button>
    `
    const correct = this.choice === q.answer
    const next = this.progress.dueAt(card)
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
                ${q.explanation !== card.quote ? html`<p id="explanation">${q.explanation}</p>` : nothing}
                <blockquote id=${q.explanation === card.quote ? 'explanation' : nothing}>${card.quote}</blockquote>
                <button class="link source" @click=${() => this.findSource(card.quote)}>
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
                ${!correct ? html`<p class="small">Added to your follow-up quiz.</p>` : nothing}
                ${next ? html`<p class="small">Review again · <time datetime=${next.toISOString()}>${dateTime(next)}</time></p>` : nothing}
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
          >${this.round === 'Quiz' ? this.quiz.title : this.round}
        </div>
        ${q ? html`<span>${this.index + 1} / ${this.queue.length}</span>` : nothing}
      </header>
      ${
        q
          ? html`<div class="bar" aria-hidden="true">
                ${this.queue.map((_, i) => html`<i class=${i < this.outcomes.length
                  ? this.outcomes[i] ? 'hit' : 'miss' : i === this.index ? 'on' : ''}></i>`)}
              </div>
              <div class="score" role="status">${this.outcomes.length
                ? 'Score · ' + this.score + ' of ' + this.outcomes.length + ' correct (' + percent(this.score, this.outcomes.length) + ')'
                : this.round === 'Follow-up quiz' ? 'Missed questions only' : this.round === 'Spaced review' ? 'Due now' : 'Score · No answers yet'}</div>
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
