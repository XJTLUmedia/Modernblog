import { html, LitElement, nothing, type PropertyValues } from 'lit'
import { keyed } from 'lit/directives/keyed.js'
import { parseQuiz, sizeLimit, type Exercise, type Question, type Quiz } from './model'
import { findPassages } from './passages'
import { highlightPassage, type SourceHighlight } from './highlight'
import { Progress, type LinkedCards, type Response } from './progress'
import { shuffle } from 'es-toolkit/array'
import { reviewAnswers, examSummary } from './review'
import { styles } from './reader-style'

// esbuild removes the hosted-quiz loader entirely from the toolbar package.
declare const __MODERNBLOG_EXTENSION__: boolean

export type Round = 'Quiz' | 'Follow-up quiz' | 'Spaced review' | 'Starred' | 'Unsure' | 'Mixed practice' | 'Practice exam'
const modes = ['Practice', 'Recall first', 'Practice exam'] as const
type Mode = typeof modes[number]
export type ExamStep = { current: boolean; answered: boolean; unsure: boolean; go: () => void }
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
  linkedCards?: LinkedCards
  startRound?: Round
  topics?: Map<string, string>
  refreshSource?: () => void
  verifySource?: (quote: string, reveal: boolean) => Promise<boolean>
  onReturn?: () => void
  onStudyStage?: (stage: 'practice' | 'recall' | 'exam' | 'review') => void
  onExamUpdate?: (items: ExamStep[]) => void
  private quiz?: Quiz
  private progress!: Progress
  private request?: AbortController
  private error = ''
  private queue: Question[] = []
  private original: Question[] = []
  private index = 0
  private round: Round = 'Quiz'
  private outcomes: boolean[] = []
  private exercise?: Exercise
  private mode: Mode = 'Practice'
  private recall = false
  private written = ''
  private unsure = false
  private savingStar = false
  private examReview = false
  private exam = new Map<Question, Response>()
  private order: number[] = []
  private reviewSource = ''
  private choice = -1
  private checked = false
  private pending = false
  private stale = false
  private finding = ''
  private confirmReset = false
  private timer?: number
  private highlight?: SourceHighlight
  private syncProgress = (event: Event) => {
    if (event.composedPath()[0] === this) return
    if (!this.quiz || !this.progress.sync(event instanceof StorageEvent ? event : undefined)) return
    clearTimeout(this.timer)
    this.timer = undefined
    if (!this.progress.count && !this.queue[this.index] && !this.quiz.questions.some(q => this.progress.starred(q))) this.begin(this.quiz.questions, false)
    else this.requestUpdate()
  }

  connectedCallback() {
    super.connectedCallback()
    window.addEventListener('storage', this.syncProgress)
    window.addEventListener('modernblog-progress', this.syncProgress)
    window.addEventListener('pageshow', this.syncProgress)
    if (this.hasUpdated) void this.load()
  }
  disconnectedCallback() {
    super.disconnectedCallback()
    window.removeEventListener('storage', this.syncProgress)
    window.removeEventListener('modernblog-progress', this.syncProgress)
    window.removeEventListener('pageshow', this.syncProgress)
    this.request?.abort()
    this.highlight?.cancel()
    clearTimeout(this.timer)
    this.timer = undefined
  }
  protected updated(changed: PropertyValues) {
    if (changed.has('src') || changed.has('data') || changed.has('ephemeral') || !this.request)
      void this.load()
    if (this.onExamUpdate && this.quiz) {
      const active = this.mode === 'Practice exam' && !this.stale && !this.pending
      this.onExamUpdate(active ? this.queue.map((q, i) => {
        const current = !this.examReview && this.index === i
        const answer = current ? this.response() : this.exam.get(q)
        return {
          current, answered: (answer?.choice ?? -1) >= 0, unsure: !!answer?.unsure,
          go: () => { if (this.isConnected && this.mode === 'Practice exam') this.examStep(i) },
        }
      }) : [])
    }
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
      this.progress = new Progress(quiz, !this.ephemeral, this.linkedCards)
      this.quiz = quiz
      const saved = this.progress.count || quiz.questions.some(q => this.progress.starred(q))
      this.mode = 'Practice'
      this.savingStar = false
      this.begin(saved && !this.startRound ? [] : quiz.questions, false, this.startRound ?? 'Quiz')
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
    this.mode = round === 'Practice exam' ? 'Practice exam' : this.mode === 'Recall first' ? 'Recall first' : 'Practice'
    this.original = items
    this.queue = round === 'Practice exam' ? shuffle(items) : items
    this.exam.clear()
    this.examReview = false
    this.reviewSource = ''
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
    const retry = this.round === 'Follow-up quiz' && this.mode !== 'Practice exam'
    this.exercise = q?.followUp && retry && !this.progress.usedFollowUp(q) ? q.followUp : q
    this.recall = this.mode === 'Recall first' || (retry && !q?.followUp)
    this.onStudyStage?.(!q ? 'review' : this.mode === 'Practice exam' ? 'exam' : this.recall ? 'recall' : 'practice')
    this.written = ''
    this.choice = this.exam.get(q)?.choice ?? -1
    this.unsure = this.exam.get(q)?.unsure ?? false
    const options = this.exercise?.choices ?? []
    const indexes = options.map((_, i) => i)
    const reorder = this.mode !== 'Practice exam' && (retry || (q && this.progress.seen(q)))
    this.order = reorder && !options.some(s => /\b(?:above|below|both [a-f] and [a-f])\b/i.test(s)) ? shuffle(indexes) : indexes
    this.checked = false
    this.pending = false
    this.stale = false
    this.finding = ''
    this.highlight?.cancel()
    clearTimeout(this.timer)
    this.timer = undefined
    this.requestUpdate()
  }
  private notify() {
    this.dispatchEvent(new CustomEvent('modernblog-progress', { bubbles: true, composed: true }))
    this.requestUpdate()
  }

  private async star(q: Question) {
    if (this.savingStar || this.pending) return
    const progress = this.progress
    this.savingStar = true
    try {
      await progress.star(q, !progress.starred(q))
    } finally {
      if (progress === this.progress) {
        this.savingStar = false
        this.notify()
      }
    }
  }

  private starButton(q: Question) {
    const starred = this.progress.starred(q)
    return html`<button class="star" ?disabled=${this.pending} aria-pressed=${String(starred)}
      title="Star this question to practice it later" @click=${() => this.star(q)}>
      ${starred ? 'Starred' : 'Star'}
    </button>`
  }

  private async grade(answers: Map<Question, Response>) {
    const progress = this.progress
    const current = this.queue
    // Reopen the reading before checking visible evidence. A hidden or
    // stale copy must never count as verification.
    this.onStudyStage?.('review')
    this.pending = true
    this.requestUpdate()
    // Verify every citation before recording any grades, including a batch
    // submitted from the extension after the article may have changed.
    for (const q of answers.keys()) {
      let valid = true
      if (this.passageNodes || this.hasAttribute('data-source'))
        valid = findPassages(this, q.quote, this.passageNodes).length === 1
      if (valid && this.verifySource) {
        try { valid = await this.verifySource(q.quote, false) }
        catch { valid = false }
      }
      if (progress !== this.progress || current !== this.queue || !this.isConnected) return false
      if (!valid) {
        this.pending = false
        this.stale = true
        this.requestUpdate()
        void this.focusOn('[role="alert"]')
        return false
      }
    }
    await progress.record(answers)
    if (progress !== this.progress || current !== this.queue || !this.isConnected) return false
    this.pending = false
    this.notify()
    return true
  }

  private response(): Response {
    return { choice: this.choice, unsure: this.unsure && this.choice >= 0, usedFollowUp: this.exercise === this.queue[this.index].followUp }
  }

  private async check(pass = false) {
    const q = this.queue[this.index]
    const exercise = this.exercise
    if (this.pending || this.checked || !q || !exercise || this.mode === 'Practice exam') return
    if (!pass && (this.choice < 0 || this.recall)) return
    if (pass) {
      this.choice = -1
      this.unsure = false
      this.recall = false
    }
    if (!await this.grade(new Map([[q, this.response()]]))) return
    this.checked = true
    this.outcomes.push(this.choice === exercise.answer)
    this.requestUpdate()
    void this.focusOn('.feedback')
  }

  private examStep(index: number) {
    if (this.pending) return
    const q = this.queue[this.index]
    if (!this.examReview && q) this.exam.set(q, this.response())
    this.examReview = index >= this.queue.length
    if (!this.examReview) this.index = index
    this.advanceState()
    void this.focusOn('h2')
  }

  private async submitExam() {
    if (this.pending || !this.examReview || this.mode !== 'Practice exam') return
    const answers = new Map(this.queue.map(q =>
      [q, this.exam.get(q) ?? { choice: -1, unsure: false, usedFollowUp: false }] as const))
    if (!await this.grade(answers)) return
    this.outcomes = this.queue.map(q => answers.get(q)!.choice === q.answer)
    this.round = 'Practice exam'
    this.exam.clear()
    this.examReview = false
    this.mode = 'Practice'
    this.index = this.queue.length
    this.advanceState()
    void this.focusOn('h2')
  }

  private finish() {
    this.index = this.queue.length
    this.advanceState()
    void this.focusOn('h2')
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
      const source = this.reviewSource
      const found = await this.verifySource(quote, true).catch(() => false)
      if (source !== this.reviewSource) return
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
    const uncertain = all.filter(q => this.progress.unsure(q))
    const starred = all.filter(q => this.progress.starred(q))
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
      <p class="summary">${this.progress.count} of ${all.length} practiced · ${missed.length} missed${uncertain.length ? ' · ' + uncertain.length + ' unsure' : ''}</p>
      ${total && total < this.queue.length ? html`<p class="small">You stopped early. This score covers only the answers you checked.</p>` : nothing}
      ${missed.length ? html`
        <button class="primary follow" @click=${() => this.begin(missed, true, 'Follow-up quiz')}>
          Follow-up quiz (${missed.length}) <span aria-hidden="true">→</span>
        </button>
        <p class="small">Practice just the questions you missed. Your first score stays the same.</p>` : nothing}
      ${starred.length || uncertain.length ? html`<div class="buttons targets">
        ${uncertain.length ? html`<button class="outline" @click=${() => this.begin(uncertain, true, 'Unsure')}>Practice unsure (${uncertain.length})</button>` : nothing}
        ${starred.length ? html`<button class="outline" @click=${() => this.begin(starred, true, 'Starred')}>Practice starred (${starred.length})</button>` : nothing}
      </div>` : nothing}
      ${reviewAnswers(all, this.progress, q => this.topic(q), group => this.begin(group),
        q => this.starButton(q), q => this.sourceButton(q))}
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
        <button class="outline" @click=${() => this.begin(all, true, 'Practice exam')}>Practice exam</button>
      </div>
      ${
        this.linkedCards ? html`<p class="small">Answers update the original quizzes in My quizzes.</p>` : this.confirmReset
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
                  this.notify()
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

  private sourceButton(card: Question) {
    const selected = this.reviewSource === card.id
    return html`
      <button class="link source" data-key=${card.id} @click=${() => {
        this.onReturn?.()
        this.finding = ''
        this.reviewSource = card.id
        void this.findSource(card.quote)
      }}>Find in article <span aria-hidden="true">↗</span></button>
      ${selected && this.finding === 'found' ? html`<button class="back" @click=${() => {
        this.onReturn?.()
        this.finding = ''
        this.highlight?.cancel()
        this.requestUpdate()
        void this.focusOn('.source[data-key="' + card.id + '"]')
      }}>Back to question ↓</button>` : selected ? html`<span role="status">${this.finding}</span>` : nothing}
    `
  }

  private topic(q: Question) {
    return this.topics?.get(q.id) || this.linkedCards?.get(q.id)?.title || ''
  }

  private modes() {
    if (this.checked || this.outcomes.length || this.index || this.exam.size || this.examReview || this.stale) return nothing
    return html`<div class="modes" role="group" aria-label="Study mode">
      ${modes.map(mode => html`<button aria-pressed=${String(this.mode === mode)} ?disabled=${this.pending}
        @click=${() => {
          if (this.mode === mode) return
          if (this.mode === 'Practice exam') {
            this.queue = this.original
            if (this.round === 'Practice exam') this.round = 'Quiz'
          }
          this.mode = mode
          if (mode === 'Practice exam') this.queue = shuffle(this.original)
          this.advanceState()
        }}>${mode}</button>`)}
    </div>`
  }

  private examControls() {
    return html`
      <label class="uncertain"><input type="checkbox" .checked=${this.unsure}
        @change=${(e: Event) => { this.unsure = (e.target as HTMLInputElement).checked; this.requestUpdate() }}>I’m unsure</label>
      <div class="buttons exam-buttons">
        <button class="outline" ?disabled=${!this.index} @click=${() => this.examStep(this.index - 1)}>Previous</button>
        <button @click=${() => this.examStep(this.index + 1)}>
          ${this.index === this.queue.length - 1 ? 'Review exam' : this.choice < 0 ? 'Skip for now' : 'Next question'}
        </button>
      </div>
      ${this.index !== this.queue.length - 1
        ? html`<button class="link" @click=${() => this.examStep(this.queue.length)}>Review exam</button>` : nothing}
      ${this.choice >= 0 ? html`<button class="link clear" @click=${() => {
        this.choice = -1
        this.requestUpdate()
      }}>Clear answer</button>` : nothing}
      <p class="small">Untimed · Answers stay in this tab until you submit. Leaving clears an unfinished exam.</p>
    `
  }

  private practiceControls() {
    return html`
      <div class="tool-line">
        <label class="uncertain" title="Even if correct, this question will be included in your unsure list.">
          <input type="checkbox" .checked=${this.unsure} ?disabled=${this.pending}
            @change=${(e: Event) => { this.unsure = (e.target as HTMLInputElement).checked }}>I’m unsure
        </label>
        <button class="link" ?disabled=${this.pending} title="See feedback and count this as missed"
          @click=${() => this.check(true)}>I don’t know</button>
      </div>
      <button class="primary" ?disabled=${this.pending || this.choice === -1} @click=${() => this.check()}>
        Check answer <span aria-hidden="true">→</span>
      </button>
      ${this.outcomes.length ? html`<button class="link reset" ?disabled=${this.pending} @click=${this.finish}>Finish practice early</button>` : nothing}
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
    if (this.examReview) return examSummary(this.queue, this.exam, this.pending,
      index => this.examStep(index), () => void this.submitExam(), () => {
        this.mode = 'Practice'
        this.begin(this.original, true, this.round === 'Practice exam' ? 'Quiz' : this.round)
      })
    if (this.recall) return html`
      <h2 id="prompt" tabindex="-1">${q.prompt}</h2>
      <p class="recall">Recall the answer before looking at the choices.</p>
      <textarea rows="3" maxlength="1200" autocomplete="off" aria-label="Your recall notes" placeholder="Write from memory (optional)"
        .value=${this.written} @input=${(e: Event) => { this.written = (e.target as HTMLTextAreaElement).value }}></textarea>
      <p class="small">Only your choice is scored. This note clears on the next question.</p>
      <button class="primary" @click=${() => {
        this.recall = false
        this.requestUpdate()
        void this.focusOn('input')
      }}>Show choices <span aria-hidden="true">→</span></button>
      <div class="buttons">
        <button class="link" ?disabled=${this.pending} title="See feedback and count this as missed"
          @click=${() => this.check(true)}>I don’t know</button>
        ${this.outcomes.length ? html`<button class="link" ?disabled=${this.pending} @click=${this.finish}>Finish practice early</button>` : nothing}
      </div>
    `
    const correct = this.choice === q.answer
    const next = this.progress.dueAt(card)
    return html`
      <h2 tabindex="-1" id="prompt">${q.prompt}</h2>
      ${this.written.trim() ? html`<p class="written"><b>From memory</b> · ${this.written}</p>` : nothing}
      <fieldset aria-labelledby="prompt" ?disabled=${this.checked || this.pending}>
        ${this.order.map(
          i => html`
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
              <span>${q.choices[i]}</span>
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
                ${this.sourceButton(card)}
                ${this.choice === -1 ? html`<p class="small">You chose “I don’t know.” This counts as a missed question.</p>` : nothing}
                ${this.unsure ? html`<p class="small">Marked unsure. You can practice it again in your results.</p>` : nothing}
                ${!correct ? html`<p class="small">Added to your follow-up quiz.</p>` : nothing}
                ${next ? html`<p class="small">Review again · <time datetime=${next.toISOString()}>${dateTime(next)}</time></p>` : nothing}
              </div>
              <button class="primary" @click=${this.next}>
                ${this.index === this.queue.length - 1 ? 'See results' : 'Next question'}
                <span aria-hidden="true">→</span>
              </button>`
          : this.mode === 'Practice exam' ? this.examControls() : this.practiceControls()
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
    const testing = this.mode === 'Practice exam'
    return html`<section class="box" aria-label=${this.quiz.title}>
      <header>
        <div>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M12 2c0 6-4 10-10 10 6 0 10 4 10 10 0-6 4-10 10-10-6 0-10-4-10-10Z"
              fill="currentColor"
            /></svg
          >${testing ? 'Practice exam' : this.round === 'Quiz' ? this.quiz.title : this.round}
        </div>
        ${q && !this.examReview ? html`<span>${this.index + 1} / ${this.queue.length}</span>` : nothing}
      </header>
      ${
        q
          ? html`${this.modes()}
              <div class="bar" aria-hidden="true">
                ${this.queue.map((item, i) => html`<i class=${testing && (this.exam.get(item)?.choice ?? -1) >= 0 ? 'on' : i < this.outcomes.length
                  ? this.outcomes[i] ? 'hit' : 'miss' : i === this.index ? 'on' : ''}></i>`)}
              </div>
              ${!this.examReview ? html`<div class="tool-line">
                <div class="score" role="status">${testing ? 'Score after submission' : this.outcomes.length
                ? 'Score · ' + this.score + ' of ' + this.outcomes.length + ' correct (' + percent(this.score, this.outcomes.length) + ')'
                : this.round === 'Follow-up quiz' ? 'Missed questions only' : this.round === 'Spaced review' ? 'Due now' : 'Score · No answers yet'}</div>
                ${this.starButton(q)}
              </div>
              ${this.topic(q) ? html`<div class="topic">${this.topic(q)}</div>` : nothing}` : nothing}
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
