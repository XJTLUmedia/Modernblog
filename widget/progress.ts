import { createEmptyCard, fsrs, Rating, type Card } from 'ts-fsrs'
import { label } from './identity'
import { type Quiz, type Question } from './model'

const scheduler = fsrs({ enable_fuzz: false })
// Only store answer positions. -1 means the learner passed.
export type Response = { choice: number; unsure: boolean; usedFollowUp: boolean }
type RecordItem = Partial<Response> & {
  fingerprint: string
  starred: boolean
  correct?: boolean
  firstCorrect?: boolean
  firstChoice?: number
  card?: Card
}
export type CardLink = { quiz: Quiz; question: Question; title: string }
export type LinkedCards = Map<string, CardLink>

function restore(row: unknown, question: Question): RecordItem | undefined {
  if (!row || typeof row !== 'object') return
  const { correct, fingerprint, card, firstCorrect, usedFollowUp, choice, firstChoice, unsure } = row as RecordItem
  const serialized = JSON.stringify(question)
  const key = label(serialized)
  if (fingerprint !== key && fingerprint !== serialized) return
  const starred = (row as RecordItem).starred === true
  if (!card && starred) return { fingerprint: key, starred }
  if (typeof correct !== 'boolean' || !card || typeof card !== 'object') return
  // Ignore invalid dates, out-of-range scheduler state and any unrelated fields
  // stored by a previous embed or another script on this origin.
  if (typeof card.due !== 'string' || typeof card.last_review !== 'string') return
  const due = new Date(card.due)
  const last_review = new Date(card.last_review)
  const { state, stability, difficulty, elapsed_days, scheduled_days, learning_steps, reps, lapses } = card
  if (!Number.isFinite(due.valueOf()) || !Number.isFinite(last_review.valueOf()) ||
      due < last_review || ![1, 2, 3].includes(state) ||
      !Number.isFinite(stability) || stability <= 0 || !Number.isFinite(difficulty) ||
      difficulty < 1 || difficulty > 10 || reps < 1 || lapses > reps ||
      ![elapsed_days, scheduled_days, learning_steps, reps, lapses].every(n => Number.isSafeInteger(n) && n >= 0))
    return
  const valid = (index: number | undefined, answer: boolean | undefined, follow: boolean) => {
    const exercise = follow && question.followUp ? question.followUp : question
    if (index !== undefined && Number.isInteger(index) && index >= -1 && index < exercise.choices.length &&
      (index === exercise.answer) === answer) return index
  }
  return {
    fingerprint: key, starred, unsure: unsure === true,
    choice: valid(choice, correct, !!usedFollowUp),
    firstChoice: valid(firstChoice, firstCorrect, false),
    correct,
    // Older multi-attempt records did not retain the initial outcome.
    firstCorrect: typeof firstCorrect === 'boolean' ? firstCorrect : reps === 1 ? correct : undefined,
    usedFollowUp: usedFollowUp === true,
    card: { due, last_review, state, stability, difficulty, elapsed_days, scheduled_days, learning_steps, reps, lapses },
  }
}

class History {
  private entries = new Map<string, RecordItem>()
  private readonly key: string
  persistent: boolean
  resetFailed = false

  constructor(private readonly quiz: Quiz, private readonly save: boolean) {
    this.key = 'modernblog:1:' + quiz.id
    this.persistent = save
    this.sync()
  }

  sync(event?: StorageEvent) {
    if (!this.persistent || (event && event.key !== null && event.key !== this.key)) return false
    try {
      const raw = localStorage.getItem(this.key)
      const rows = raw && raw.length <= 600_000 ? JSON.parse(raw) : null
      const next = new Map<string, RecordItem>()
      if (rows && typeof rows === 'object' && !Array.isArray(rows)) {
        for (const q of this.quiz.questions) {
          const entry = Object.hasOwn(rows, q.id) && restore(rows[q.id], q)
          if (entry) next.set(q.id, entry)
        }
      }
      this.entries = next
    } catch (error) {
      if (error instanceof SyntaxError) this.entries.clear()
      else this.persistent = false
    }
    return true
  }

  get(q: Question) { return this.entries.get(q.id) }

  private write() {
    if (!this.persistent) return
    try {
      if (this.entries.size) localStorage.setItem(this.key, JSON.stringify(Object.fromEntries(this.entries)))
      else localStorage.removeItem(this.key)
    } catch {
      this.persistent = false
    }
  }

  star(q: Question, starred: boolean) {
    return this.change(() => {
      this.sync()
      const current = this.get(q)
      if (!current?.card && !starred) this.entries.delete(q.id)
      else this.entries.set(q.id, { ...current, fingerprint: label(JSON.stringify(q)), starred })
      this.write()
    })
  }

  // Serialize read-modify-write with every other tab for this quiz. On older
  // browsers, re-read synchronously just before a write to merge sequential edits.
  private async change(action: () => void) {
    if (!this.save) return action()
    let started = false
    const run = () => {
      started = true
      action()
    }
    try {
      if (navigator.locks) {
        const controller = new AbortController()
        const timer = window.setTimeout(() => controller.abort(), 1500)
        try {
          await navigator.locks.request(this.key, { signal: controller.signal }, run)
          return
        } finally {
          window.clearTimeout(timer)
        }
      }
    } catch (e) {
      if (started) throw e
      // Storage policies may block Web Locks independently of local storage.
    }
    run()
  }

  record(batch: Map<Question, Response>) {
    return this.change(() => {
      this.sync()
      const now = new Date()
      for (const [q, response] of batch) {
        const previous = this.entries.get(q.id)
        const exercise = response.usedFollowUp && q.followUp ? q.followUp : q
        const correct = response.choice === exercise.answer
        const grade = !correct ? Rating.Again : response.unsure ? Rating.Hard : Rating.Good
        let card: Card
        try {
          card = scheduler.next(previous?.card ?? createEmptyCard(now), now, grade).card
        } catch {
          card = scheduler.next(createEmptyCard(now), now, grade).card
        }
        this.entries.set(q.id, {
          fingerprint: label(JSON.stringify(q)), starred: !!previous?.starred, ...response, correct, card,
          firstCorrect: previous?.card ? previous.firstCorrect : correct,
          firstChoice: previous?.card ? previous.firstChoice : response.usedFollowUp ? undefined : response.choice,
        })
      }
      this.write()
    })
  }

  clear() {
    return this.change(() => {
      this.entries.clear()
      this.resetFailed = false
      if (!this.save) return
      try {
        localStorage.removeItem(this.key)
        this.persistent = true
      } catch {
        this.persistent = false
        this.resetFailed = true
      }
    })
  }
}

// Mixed sessions borrow original cards. The link map comes from the app and
// cannot be supplied by an imported draft or a publisher's JSON.
export class Progress {
  private stores = new Map<string, History>()
  private origin = new Map<string, { store: History; card: Question }>()

  constructor(private readonly quiz: Quiz, save: boolean, links?: LinkedCards) {
    for (const q of quiz.questions) {
      const link = links?.get(q.id)
      const source = link?.quiz ?? quiz
      let store = this.stores.get(source.id)
      if (!store) {
        store = new History(source, save)
        this.stores.set(source.id, store)
      }
      this.origin.set(q.id, { store, card: link?.question ?? q })
    }
  }

  get persistent() { return [...this.stores.values()].every(s => s.persistent) }
  get resetFailed() { return [...this.stores.values()].some(s => s.resetFailed) }
  get count() { return this.quiz.questions.filter(q => this.seen(q)).length }
  get firstScore() {
    const known = this.quiz.questions.map(q => this.get(q)?.firstCorrect).filter(x => x !== undefined)
    return { correct: known.filter(Boolean).length, total: known.length }
  }
  get(q: Question) {
    const { store, card } = this.origin.get(q.id)!
    return store.get(card)
  }
  starred(q: Question) { return !!this.get(q)?.starred }
  unsure(q: Question) { return !!this.get(q)?.unsure }
  usedFollowUp(q: Question) { return !!this.get(q)?.usedFollowUp }
  missed(q: Question) { return this.get(q)?.correct === false }
  seen(q: Question) { return !!this.get(q)?.card }
  dueAt(q: Question) { return this.get(q)?.card?.due }
  nextAfter(now: number) {
    const times = this.quiz.questions.map(q => this.dueAt(q)?.valueOf() ?? 0).filter(t => t > now)
    return times.length ? new Date(Math.min(...times)) : null
  }
  sync(event?: StorageEvent) {
    let changed = false
    for (const store of this.stores.values()) if (store.sync(event)) changed = true
    return changed
  }
  star(q: Question, starred: boolean) {
    const { store, card } = this.origin.get(q.id)!
    return store.star(card, starred)
  }
  async record(answers: Map<Question, Response>) {
    const batches = new Map<History, Map<Question, Response>>()
    for (const [q, response] of answers) {
      const { store, card } = this.origin.get(q.id)!
      if (!batches.has(store)) batches.set(store, new Map())
      batches.get(store)!.set(card, response)
    }
    await Promise.all([...batches].map(([store, batch]) => store.record(batch)))
  }
  async clear() {
    await Promise.all([...this.stores.values()].map(store => store.clear()))
  }
}
