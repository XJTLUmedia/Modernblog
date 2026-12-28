import { createEmptyCard, fsrs, Rating, type Card } from 'ts-fsrs'
import { label } from './identity'
import { type Quiz, type Question } from './model'

const scheduler = fsrs({ enable_fuzz: false })
type RecordItem = {
  fingerprint: string
  correct: boolean
  firstCorrect?: boolean
  usedFollowUp: boolean
  card: Card
}

function restore(row: unknown, question: Question): RecordItem | undefined {
  if (!row || typeof row !== 'object') return
  const { correct, fingerprint, card, firstCorrect, usedFollowUp } = row as RecordItem
  if (typeof correct !== 'boolean' || !card || typeof card !== 'object') return
  const serialized = JSON.stringify(question)
  const key = label(serialized)
  if (fingerprint !== key && fingerprint !== serialized) return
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
  return {
    fingerprint: key,
    correct,
    // Older multi-attempt records did not retain the initial outcome.
    firstCorrect: typeof firstCorrect === 'boolean' ? firstCorrect : reps === 1 ? correct : undefined,
    usedFollowUp: usedFollowUp === true,
    card: { due, last_review, state, stability, difficulty, elapsed_days, scheduled_days, learning_steps, reps, lapses },
  }
}

export class Progress {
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

  get count() {
    return this.entries.size
  }
  get firstScore() {
    const known = [...this.entries.values()].filter(item => item.firstCorrect !== undefined)
    return { correct: known.filter(item => item.firstCorrect).length, total: known.length }
  }
  usedFollowUp(q: Question) {
    return this.entries.get(q.id)?.usedFollowUp === true
  }
  missed(q: Question) {
    return this.entries.get(q.id)?.correct === false
  }
  seen(q: Question) {
    return this.entries.has(q.id)
  }
  dueAt(q: Question) {
    return this.entries.get(q.id)?.card.due
  }
  nextAfter(now: number) {
    const times = Array.from(this.entries.values(), (item) => item.card.due.valueOf()).filter(t => t > now)
    return times.length ? new Date(Math.min(...times)) : null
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

  record(q: Question, correct: boolean, usedFollowUp = false) {
    return this.change(() => {
      this.sync()
      const previous = this.entries.get(q.id)
      const now = new Date()
      const grade = correct ? Rating.Good : Rating.Again
      let card: Card
      try {
        card = scheduler.next(previous?.card ?? createEmptyCard(now), now, grade).card
      } catch {
        card = scheduler.next(createEmptyCard(now), now, grade).card
      }
      this.entries.set(q.id, {
        fingerprint: label(JSON.stringify(q)), correct, card, usedFollowUp,
        firstCorrect: previous ? previous.firstCorrect : correct,
      })
      if (this.persistent) {
        try {
          localStorage.setItem(this.key, JSON.stringify(Object.fromEntries(this.entries)))
        } catch {
          this.persistent = false
        }
      }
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
