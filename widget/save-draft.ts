import { normalize, type Quiz } from './model'
import type { Block } from './source'

export const draftLimit = 8 * 1024 * 1024

export function draftData(quiz: Quiz, blocks: Block[], includeText = false) {
  const cited: number[] = []
  const kept = blocks.filter((block, index) => {
    const used = quiz.questions.some(q => block.text.includes(normalize(q.quote)))
    if (used) cited.push(index + 1)
    return includeText || used
  })
  const passages = kept.map(b => b.text)
  const sections = includeText ? kept.map(b => b.section || '') : undefined
  const reviewOnly = kept.some(b => b.reviewOnly) ? kept.map(b => !!b.reviewOnly) : undefined
  const coverage = { selected: blocks.length, cited, included: includeText ? 'selected' : 'cited' }
  return JSON.stringify({ draft: quiz, passages, sections, reviewOnly, coverage }, null, 2)
}

// Older drafts only have passages. The quiz schema still limits the number
// of questions to 25, independently of how many selected paragraphs are saved.
export function draftBlocks(data: { passages?: unknown; sections?: unknown; reviewOnly?: unknown }): Block[] {
  const { passages, sections, reviewOnly } = data
  if (!Array.isArray(passages) || !passages.length ||
    !passages.every(s => typeof s === 'string' && s.length <= 6000) ||
    (reviewOnly !== undefined && (!Array.isArray(reviewOnly) || reviewOnly.length !== passages.length ||
      !reviewOnly.every(value => typeof value === 'boolean'))) ||
    (sections !== undefined && (!Array.isArray(sections) || sections.length !== passages.length ||
      !sections.every(s => typeof s === 'string' && s.length <= 180)))) throw new Error('Invalid source passages.')
  return passages.map((p, i) => ({ text: normalize(p), section: sections?.[i], reviewOnly: reviewOnly?.[i] }))
}

export function saveDraft(quiz: Quiz, blocks: Block[], includeText = false) {
  const download = document.createElement('a')
  download.href = URL.createObjectURL(
    new Blob([draftData(quiz, blocks, includeText)], { type: 'application/json' }),
  )
  download.download = 'modernblog-draft.json'
  download.click()
  setTimeout(() => URL.revokeObjectURL(download.href), 5000)
}
