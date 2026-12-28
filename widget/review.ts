import { html, nothing, type TemplateResult } from 'lit'
import type { Question } from './model'
import type { Progress, Response } from './progress'

function choice(q: Question, index: number | undefined, followUp = false) {
  if (index === undefined) return 'Not recorded'
  if (index === -1) return 'No answer'
  return (followUp && q.followUp ? q.followUp : q).choices[index]
}

export function examSummary(questions: Question[], answers: Map<Question, Response>, busy: boolean,
  go: (index: number) => void, submit: () => void, cancel: () => void) {
  const blank = questions.filter(q => (answers.get(q)?.choice ?? -1) < 0).length
  const uncertain = questions.filter(q => answers.get(q)?.unsure).length
  return html`
    <h2 tabindex="-1">Check your answers</h2>
    <p class="summary">${questions.length - blank} answered · ${blank} blank · ${uncertain} unsure</p>
    <p class="small">Change any answer before submitting. Blank answers count as missed.
      Only submission updates scores and review dates.</p>
    <ol class="exam-list">
      ${questions.map((q, i) => {
        const answer = answers.get(q)
        return html`<li><button class="outline" ?disabled=${busy} @click=${() => go(i)}>
          <span>${i + 1}. ${q.prompt}</span>
          <span class=${!answer || answer.choice < 0 ? 'miss' : 'small'}>${choice(q, answer?.choice ?? -1)}${answer?.unsure ? ' · Unsure' : ''}</span>
          <span class="change">Change answer</span>
        </button></li>`
      })}
    </ol>
    <button class="primary" ?disabled=${busy || blank === questions.length}
      @click=${submit}>${busy ? 'Checking sources…' : 'Submit exam'}</button>
    ${blank === questions.length ? html`<p class="small">Answer at least one question to submit.</p>` : nothing}
    <button class="link reset" ?disabled=${busy} @click=${cancel}>Discard exam and return to practice</button>
  `
}

export function reviewAnswers(questions: Question[], progress: Progress, topic: (q: Question) => string,
  repeat: (group: Question[]) => void, star: (q: Question) => TemplateResult,
  source: (q: Question) => TemplateResult) {
  const seen = questions.filter(q => progress.seen(q))
  if (!seen.length) return nothing
  const groups = new Map<string, Question[]>()
  for (const q of questions) {
    const key = topic(q)
    if (!key) continue
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key)!.push(q)
  }
  return html`
    ${groups.size > 1 ? html`<details class="report">
      <summary>Progress by topic</summary>
      <ul>${[...groups].map(([name, cards]) => {
        const tried = cards.filter(q => progress.seen(q))
        const weak = cards.filter(q => progress.missed(q) || progress.unsure(q))
        return html`<li>
          <b>${name}</b>
          <div>${tried.length - weak.length} confident and correct · ${weak.length} to revisit · ${cards.length - tried.length} new</div>
          <button class="link" @click=${() => repeat(weak.length ? weak : cards)}>
            ${weak.length ? 'Retry weak questions' : 'Practice this topic'} (${weak.length || cards.length})
          </button>
        </li>`
      })}</ul>
    </details>` : nothing}
    <details class="report">
      <summary>Review answers (${seen.length})</summary>
      <p class="small">Latest answers, with missed and uncertain ones first.</p>
      <ol>
      ${seen.sort((a, b) => Number(progress.missed(b)) - Number(progress.missed(a)) ||
        Number(progress.unsure(b)) - Number(progress.unsure(a))).map(q => {
        const row = progress.get(q)!
        const item = row.usedFollowUp && q.followUp ? q.followUp : q
        return html`<li>
          <div class="tool-line"><span class=${row.correct ? 'hit' : 'miss'}>
            ${row.correct ? 'Correct' : 'Missed'}${row.unsure ? ' · Unsure' : ''}</span>${star(q)}</div>
          ${topic(q) ? html`<div class="small">${topic(q)}</div>` : nothing}
          <b>${item.prompt}</b>
          <div>Your answer · ${choice(q, row.choice, row.usedFollowUp)}</div>
          ${!row.correct || row.choice === undefined ? html`<div class="hit">Correct answer · ${item.choices[item.answer]}</div>` : nothing}
          ${row.firstChoice !== undefined && row.firstCorrect === false && (row.usedFollowUp || row.firstChoice !== row.choice)
            ? html`<div class="small">First attempt · ${row.usedFollowUp ? q.prompt + ' ' : ''}${choice(q, row.firstChoice)}</div>` : nothing}
          ${item.explanation === q.quote ? nothing : html`<p>${item.explanation}</p>`}
          <blockquote>${q.quote}</blockquote>
          ${source(q)}
        </li>`
      })}
      </ol>
    </details>
  `
}
