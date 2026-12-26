import { normalize, type Quiz } from './model'
import type { Block } from './generate'

export function draftData(quiz: Quiz, blocks: Block[]) {
  const passages = blocks
    .filter((block) => quiz.questions.some((q) => block.text.includes(normalize(q.quote))))
    .map((b) => b.text)
  return JSON.stringify({ draft: quiz, passages }, null, 2)
}

export function saveDraft(quiz: Quiz, blocks: Block[]) {
  const download = document.createElement('a')
  download.href = URL.createObjectURL(
    new Blob([draftData(quiz, blocks)], { type: 'application/json' }),
  )
  download.download = 'modernblog-draft.json'
  download.click()
  setTimeout(() => URL.revokeObjectURL(download.href), 5000)
}
