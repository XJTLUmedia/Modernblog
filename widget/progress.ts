import { createEmptyCard, fsrs, Rating, type Card, type CardInput } from 'ts-fsrs'
import { label } from './identity'
import { type Quiz, type Question } from './model'

const scheduler = fsrs({ enable_fuzz: false })
type RecordItem = { fingerprint: string; correct: boolean; card: CardInput }

function valid(item: RecordItem | undefined, question: Question) {
  if (!item || typeof item.correct !== 'boolean') return false
  const serialized = JSON.stringify(question)
  // Older embeds wrote the full question. Accept their history without copying it forward.
  if (item.fingerprint !== label(serialized) && item.fingerprint !== serialized) return false
  const card = item.card
  return (
    card &&
    Number.isFinite(new Date(card.due).valueOf()) &&
    card.last_review &&
    Number.isFinite(new Date(card.last_review).valueOf()) &&
    [0, 1, 2, 3].includes(Number(card.state)) &&
    [
      card.stability,
      card.difficulty,
      card.elapsed_days,
      card.scheduled_days,
      card.learning_steps,
      card.reps,
      card.lapses,
    ].every((n) => Number.isFinite(n) && n >= 0)
  )
}

export class Progress {
  private entries = new Map<string, RecordItem>()
  private key: string
  persistent: boolean
  constructor(quiz: Quiz, save: boolean) {
    this.key = 'modernblog:1:' + quiz.id
    this.persistent = save
    if (!save) return
    try {
      const raw = localStorage.getItem(this.key)
      if (!raw || raw.length > 600_000) return
      const rows = JSON.parse(raw)
      for (const q of quiz.questions) {
        if (valid(rows?.[q.id], q))
          this.entries.set(q.id, { ...rows[q.id], fingerprint: label(JSON.stringify(q)) })
      }
    } catch (e) {
      if (!(e instanceof SyntaxError)) this.persistent = false
    }
  }

  get count() {
    return this.entries.size
  }
  missed(q: Question) {
    return this.entries.get(q.id)?.correct === false
  }
  seen(q: Question) {
    return this.entries.has(q.id)
  }
  due(q: Question) {
    const card = this.entries.get(q.id)?.card
    return !!card && new Date(card.due).valueOf() <= Date.now()
  }
  get next() {
    const times = Array.from(this.entries.values(), (item) => new Date(item.card.due).valueOf())
    return times.length ? new Date(Math.min(...times)) : null
  }
  record(q: Question, correct: boolean) {
    const previous = this.entries.get(q.id)?.card
    const now = new Date()
    const grade = correct ? Rating.Good : Rating.Again
    let card: Card
    try {
      card = scheduler.next(previous ?? createEmptyCard(now), now, grade).card
    } catch {
      card = scheduler.next(createEmptyCard(now), now, grade).card
    }
    this.entries.set(q.id, { fingerprint: label(JSON.stringify(q)), correct, card })
    if (this.persistent) {
      try {
        localStorage.setItem(this.key, JSON.stringify(Object.fromEntries(this.entries)))
      } catch {
        this.persistent = false
      }
    }
  }

  clear() {
    this.entries.clear()
    if (this.persistent) {
      try {
        localStorage.removeItem(this.key)
      } catch {
        this.persistent = false
      }
    }
  }
}
