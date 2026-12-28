import { createStore, del, entries, set } from 'idb-keyval'
import { shuffle } from 'es-toolkit/array'
import { html, nothing, render } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import { checkSources } from './generate'
import { label } from './identity'
import { normalize, parseQuiz, type Quiz } from './model'
import { Progress, type LinkedCards, type CardLink } from './progress'
import type { Round } from './reader'
import { saveDraft } from './save-draft'
import { topicsFor, type Block } from './source'

type Lesson = { quiz: Quiz; title: string; blocks: Block[] }
type Saved = Lesson & { subject: string; savedAt: number }
export type StudySession = Lesson & { links?: LinkedCards; round?: Round }
type Card = CardLink & { progress: Progress; section?: string }
const db = createStore('modernblog-library-v1', 'quizzes')
const byId = (name: string) => document.getElementById(name)!
const date = (when: Date) => when.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })

export function importId(quiz: Quiz) {
  return 'import-' + label(JSON.stringify(quiz.questions))
}

// Store only cited paragraphs and their headings on explicit request.
// Keep validation identical for new saves and later reads, including after upgrades.
function checked(value: Saved): Saved {
  const quiz = parseQuiz(JSON.stringify(value.quiz))
  if (quiz.id !== importId(quiz) && !/^modernblog-(auto-cache(?:-[a-z0-9]+)?|cache-guide)$/.test(quiz.id))
    throw new Error('Unknown set')
  if (typeof value.title !== 'string' || !value.title.trim() || typeof value.subject !== 'string' ||
      !Number.isFinite(value.savedAt) || !Array.isArray(value.blocks)) throw new Error('Invalid quiz details')
  const blocks = value.blocks.filter(b => typeof b.text === 'string' &&
    quiz.questions.some(q => b.text.includes(normalize(q.quote))))
    .map(b => ({ text: b.text, section: typeof b.section === 'string' ? b.section.slice(0, 180) : '' }))
  checkSources(quiz, blocks.map(b => b.text))
  return { quiz, title: value.title.trim().slice(0, 180), subject: value.subject.trim().slice(0, 64), savedAt: value.savedAt, blocks }
}

const filters = ['Due now', 'Missed', 'Unsure', 'Starred', 'New', 'All questions'] as const
type Filter = typeof filters[number]
function select(cards: Card[], filter: Filter, now: number) {
  const time = (c: Card) => c.progress.dueAt(c.question)?.valueOf() ?? Infinity
  switch (filter) {
    case 'Due now': return cards.filter(c => time(c) <= now).sort((a, b) => time(a) - time(b))
    case 'Missed': return cards.filter(c => c.progress.missed(c.question))
    case 'Unsure': return cards.filter(c => c.progress.unsure(c.question))
    case 'Starred': return cards.filter(c => c.progress.starred(c.question))
    case 'New': return cards.filter(c => !c.progress.seen(c.question))
    default: return cards
  }
}

// Two versions of an article can cite the same sentence. Show it once per
// round, and retain a unique find-in-article target for every selected card.
function mix(input: Card[], filter: Filter, count: number): StudySession {
  const links: LinkedCards = new Map()
  const blocks: Block[] = []
  const questions: Quiz['questions'] = []
  for (const { question, quiz, title, section } of filter === 'Due now' ? input : shuffle(input)) {
    const text = normalize(question.quote)
    if (blocks.some(b => b.text.includes(text) || text.includes(b.text))) continue
    const id = 'mix-' + questions.length
    questions.push({ ...question, id })
    links.set(id, { question, quiz, title })
    blocks.push({ text, section: [title, section].filter(Boolean).join(' · ') })
    if (questions.length === count) break
  }
  const round: Round = filter === 'Missed' ? 'Follow-up quiz' : filter === 'Due now' ? 'Spaced review' :
    filter === 'Starred' || filter === 'Unsure' ? filter : 'Mixed practice'
  const title = filter === 'All questions' ? 'Mixed practice' : filter + ' · My quizzes'
  return { quiz: { version: 1, title, id: 'mixed', questions }, blocks, links, round, title }
}

export class Library {
  private list: Saved[] = []
  private visible = byId('my-quizzes')
  private toggle = byId('library-toggle')
  private message = ''
  private unavailable = false
  private search = ''
  private subject = ''
  private filter?: Filter
  private limit = 10
  private removing = ''
  private editing = ''
  private timer?: number
  private revision = 0
  private channel?: BroadcastChannel

  constructor(private readonly open: (session: StudySession) => void) {
    this.toggle.onclick = () => this.reveal(this.visible.hidden)
    byId('open-library').onclick = () => this.reveal(true, true)
    byId('my-link').onclick = e => { e.preventDefault(); this.reveal(true, true) }
    document.addEventListener('modernblog-progress', () => this.draw())
    window.addEventListener('storage', e => {
      if (!e.key || e.key.startsWith('modernblog:1:')) this.draw()
    })
    window.addEventListener('pageshow', () => void this.refresh())
    try {
      this.channel = new BroadcastChannel('modernblog-library-updates')
      this.channel.onmessage = () => void this.refresh()
    } catch { /* The library also refreshes when opened. */ }
    if (location.hash === '#my-quizzes') this.reveal(true, true)
    else void this.refresh()
  }

  private reveal(show: boolean, scroll = false) {
    this.visible.hidden = !show
    this.toggle.setAttribute('aria-expanded', String(show))
    if (show) {
      this.draw()
      void this.refresh()
    }
    if (scroll) {
      this.toggle.focus({ preventScroll: true })
      byId('install').scrollIntoView({ block: 'start' })
    }
  }

  private async refresh() {
    const request = ++this.revision
    try {
      const rows = await entries<string, Saved>(db)
      if (request !== this.revision) return
      this.unavailable = false
      this.list = rows.flatMap(([id, row]) => {
        try {
          const saved = checked(row)
          return saved.quiz.id === id ? [saved] : []
        } catch { return [] }
      }).sort((a, b) => b.savedAt - a.savedAt)
      if (!this.list.some(q => q.subject === this.subject)) this.subject = ''
    } catch {
      if (request !== this.revision) return
      this.unavailable = true
    }
    this.draw()
  }

  private async save(lesson: Lesson, form: HTMLFormElement) {
    const data = new FormData(form)
    const title = String(data.get('title')).trim()
    if (!title) return 'Give this quiz a name.'
    const subject = String(data.get('subject')).trim()
    try {
      const saved = checked({ ...lesson, title, subject, savedAt: Date.now() })
      await set(saved.quiz.id, saved, db)
      this.search = this.subject = this.message = this.editing = ''
      this.filter = undefined
      await this.refresh()
      this.channel?.postMessage('refresh')
      return ''
    } catch {
      return 'Could not save to this browser. Check available storage or download a draft.'
    }
  }

  private details(lesson: Lesson, done: (result: string) => void, cancel: () => void) {
    const existing = this.list.find(s => s.quiz.id === lesson.quiz.id)
    return html`<form class="keep-form" @submit=${async (e: SubmitEvent) => {
      e.preventDefault()
      const form = e.currentTarget as HTMLFormElement
      const button = form.querySelector('button')!
      if (button.disabled) return
      button.disabled = true
      const result = await this.save(lesson, form)
      button.disabled = false
      done(result)
    }}>
      <label>Quiz name<input required name="title" maxlength="180" .value=${existing?.title ?? lesson.title}></label>
      <label>Subject (optional)<input name="subject" maxlength="64" .value=${existing?.subject ?? ''}></label>
      <button type="submit" class="action">${existing ? 'Update quiz' : 'Save quiz'}</button>
      <button type="button" class="gen-link" @click=${cancel}>Cancel</button>
      <p>Stores the questions and cited passages in this browser. Anyone using this browser profile can read them.</p>
    </form>`
  }

  offer(host: HTMLElement, current: () => Lesson | undefined) {
    let status = ''
    let active: Lesson | undefined
    let saved = false
    const draw = () => {
      render(html`${active ? this.details(active, result => {
        if (!host.isConnected) return
        status = result
        if (!result) { active = undefined; saved = true }
        draw()
      }, () => { active = undefined; status = ''; draw() }) : html`
        ${saved ? html`<button class="gen-link" @click=${() => this.reveal(true, true)}>Saved · Open My quizzes</button>` : html`
        <button class="save-local" @click=${() => {
          active = current()
          if (!active) status = 'Generate a quiz before saving it.'
          draw()
          host.querySelector('input')?.focus()
        }}>Save to My quizzes</button>`}`}
      <span role="status">${status}</span>`, host)
    }
    draw()
  }

  private async remove(lesson: Saved) {
    try {
      await del(lesson.quiz.id, db)
      this.removing = ''
      this.message = 'Removed the saved quiz. Scores and review dates are still available if you reopen the same questions.'
      await this.refresh()
      this.channel?.postMessage('refresh')
    } catch {
      this.message = 'Could not remove this quiz. Check browser storage.'
    }
    this.draw()
    this.toggle.focus({ preventScroll: true })
  }

  private row(lesson: Saved, progress: Progress, now: number) {
    const { quiz, title, subject } = lesson
    const first = progress.firstScore
    const next = progress.nextAfter(now)
    const due = quiz.questions.filter(q => (progress.dueAt(q)?.valueOf() ?? Infinity) <= now).length
    const missed = quiz.questions.filter(q => progress.missed(q)).length
    return html`<li class="lesson-row">
      <div class="lesson-info">
        ${subject ? html`<span class="subject">${subject}</span>` : nothing}
        <h4>${title}</h4>
        <p>${progress.count} of ${quiz.questions.length} practiced${first.total ? ' · First score ' + first.correct + '/' + first.total : ''}
          ${missed ? ' · ' + missed + ' missed' : ''}</p>
        ${due ? html`<p class="due">${due} due now</p>` : next ? html`<p>Next review · ${date(next)}</p>` : nothing}
      </div>
      <div class="row-tools">
        <button class="action" @click=${() => this.start(lesson)}>Open quiz</button>
        <button class="gen-link" @click=${() => {
          this.editing = this.editing === quiz.id ? '' : quiz.id
          this.message = this.removing = ''
          this.draw()
          this.visible.querySelector<HTMLInputElement>('.keep-form input')?.focus()
        }}>Rename</button>
        <button class="gen-link" @click=${() => saveDraft({ ...quiz, title: title.slice(0, 120) }, lesson.blocks)}>Download draft</button>
        <button class="gen-link" @click=${() => {
          this.removing = quiz.id
          this.editing = this.message = ''
          this.draw()
        }}>Remove</button>
      </div>
      ${this.editing === quiz.id ? this.details(lesson, message => {
        this.message = message || 'Quiz updated.'
        this.draw()
      }, () => { this.editing = ''; this.draw() }) : nothing}
      ${this.removing === quiz.id ? html`<div class="remove-confirm">
        <p>Remove this saved copy and its cited passages? This keeps your scores. To erase them too, reset progress inside the quiz first.</p>
        <button class="remove" @click=${() => this.remove(lesson)}>Remove saved quiz</button>
        <button class="gen-link" @click=${() => { this.removing = ''; this.draw() }}>Cancel</button>
      </div>` : nothing}
    </li>`
  }

  private start(session: StudySession) {
    this.reveal(false)
    this.open(session)
  }

  private draw() {
    clearTimeout(this.timer)
    const now = Date.now()
    const items = this.list.map(lesson => {
      const progress = new Progress(lesson.quiz, true)
      return { lesson, progress }
    })
    const allDue = items.reduce((n, { lesson, progress }) => n +
      lesson.quiz.questions.filter(q => (progress.dueAt(q)?.valueOf() ?? Infinity) <= now).length, 0)
    const next = Math.min(...items.map(({ progress }) => progress.nextAfter(now)?.valueOf() ?? Infinity))
    if (Number.isFinite(next))
      this.timer = window.setTimeout(() => this.draw(), Math.min(2147483647, Math.max(150, next - now + 50)))
    this.toggle.textContent = 'My quizzes' + (items.length ? ' (' + items.length + ')' : '') + (allDue ? ' · ' + allDue + ' due' : '')
    if (this.visible.hidden) return

    const search = this.search.trim().toLowerCase()
    const result = items.filter(({ lesson }) => (!this.subject || this.subject === lesson.subject) &&
      (lesson.title + ' ' + lesson.subject).toLowerCase().includes(search))
    const subjects = [...new Set(this.list.map(x => x.subject).filter(Boolean))].sort()
    const cards = result.flatMap(({ lesson, progress }) => {
      const { quiz, title } = lesson
      const topics = topicsFor(quiz, lesson.blocks)
      return quiz.questions.map(question => ({ quiz, question, title, progress, section: topics.get(question.id) }))
    })
    const active = this.filter ?? filters.find(f => select(cards, f, now).length) ?? 'All questions'
    const pool = select(cards, active, now)
    const target = Math.min(pool.length, this.limit)
    render(html`<section class="library" aria-label="My quizzes">
      <div class="gen-heading">
        <h3>My quizzes</h3>
        <button class="gen-link" @click=${() => {
          this.reveal(false)
          this.toggle.focus()
        }}>Close library</button>
      </div>
      <p class="library-note">Saved on this device. Download a draft to keep a copy of the questions and sources.</p>
      ${this.unavailable ? html`<p role="alert">Browser storage is unavailable. Use Save draft and Open file instead.</p>` : nothing}
      <p role="status">${this.message}</p>
      ${!items.length && !this.unavailable ? html`<div class="library-empty">
        <strong>Save your first set</strong>
        <p>Choose “Save to My quizzes” on a quiz to return here, combine subjects and see what’s due.</p>
        <button class="action" @click=${() => {
          this.reveal(false)
          byId('install').scrollIntoView()
          byId('file-mode').focus({ preventScroll: true })
        }}>Add study material</button>
      </div>` : nothing}
      ${items.length ? html`<div class="library-filters">
        <label>Find a quiz<input type="search" placeholder="Quiz name or subject" .value=${this.search}
            @input=${(e: Event) => { this.search = (e.target as HTMLInputElement).value; this.filter = undefined; this.draw() }}></label>
        ${subjects.length ? html`<label>Subject<select @change=${(e: Event) => {
          this.subject = (e.target as HTMLSelectElement).value
          this.filter = undefined
          this.draw()
        }}><option value="" .selected=${!this.subject}>All subjects</option>
        ${subjects.map(s => html`<option .selected=${this.subject === s} .value=${s}>${s}</option>`)}
        </select></label>` : nothing}
      </div>
      ${!result.length ? html`<p>No quizzes match. <button class="gen-link" @click=${() => {
        this.search = this.subject = ''
        this.filter = undefined
        this.draw()
      }}>Clear filters</button></p>` : html`<div class="plan">
        <h4>Study across ${result.length + (result.length === 1 ? ' quiz' : ' quizzes')}</h4>
        <div class="filter-row" role="group" aria-label="Questions to practice">
          ${filters.map(f => {
            const n = select(cards, f, now).length
            return html`<button ?disabled=${!n} aria-pressed=${String(active === f)}
              @click=${() => { this.filter = f; this.draw() }}>${f} <b>${n}</b></button>`
          })}
        </div>
        <div class="plan-controls">
          <label>Session size<select .value=${String(this.limit)}
            @change=${(e: Event) => { this.limit = Number((e.target as HTMLSelectElement).value); this.draw() }}>
            ${[5, 10, 15, 25].map(n => html`<option value=${n} .selected=${this.limit === n}>Up to ${n}</option>`)}
          </select></label>
          <button class="action" ?disabled=${!target}
            @click=${() => this.start(mix(pool, active, this.limit))}>Start practice</button>
        </div>
        <p class="library-note">${active === 'Due now' ? 'Oldest due first.' : 'Random order.'} Repeated passages appear once. Scores update the original quizzes.</p>
      </div>
      <ul class="lesson-list">${repeat(result, x => x.lesson.quiz.id, x => this.row(x.lesson, x.progress, now))}</ul>`}` : nothing}
    </section>`, this.visible)
  }
}
