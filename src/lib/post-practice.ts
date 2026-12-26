import { parseQuiz, sizeLimit } from '../../widget/model'
import { passages, checkSources } from '../../widget/markdown'

export function encodePractice(input: unknown, article: string): string | null {
  if (input == null || (typeof input === 'string' && !input.trim())) return null
  const raw = typeof input === 'string' ? input : JSON.stringify(input)
  if (!raw || Buffer.byteLength(raw) > sizeLimit) throw new Error('Quiz exceeds 512 KiB.')
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    throw new Error('Enter valid quiz JSON or a list of reflection prompts.')
  }
  if (Array.isArray(parsed)) {
    if (!parsed.every((item) => typeof item === 'string')) throw new Error('Expected one prompt per line.')
    const prompts = parsed.map((item: string) => item.trim()).filter(Boolean)
    return prompts.length ? JSON.stringify(prompts) : null
  }
  return JSON.stringify(checkSources(parseQuiz(raw), passages(article)))
}
