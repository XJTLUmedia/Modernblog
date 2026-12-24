import { parseQuiz } from '../../widget/model'
import { passages, checkSources } from '../../widget/markdown'

export function encodePractice(input: unknown, article: string): string | null {
  if (input === null || input === undefined || input === '') return null
  const parsed: unknown = typeof input === 'string' ? JSON.parse(input) : input
  if (Array.isArray(parsed)) {
    if (!parsed.every((item) => typeof item === 'string')) throw new Error('Expected one prompt per line.')
    return JSON.stringify(parsed)
  }
  return JSON.stringify(checkSources(parseQuiz(JSON.stringify(parsed)), passages(article)))
}
