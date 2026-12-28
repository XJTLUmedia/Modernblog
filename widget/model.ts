import * as v from 'valibot'

// Renderers can add or remove invisible break opportunities during layout.
// Keep the same question and source identity when the wording has not changed.
export const normalize = (value: string) => value.replace(/[\u00ad\u200b]/gu, '').replace(/\s+/gu, ' ').trim()
const text = (limit: number) => v.pipe(v.string(), v.trim(), v.nonEmpty(), v.maxLength(limit))
const id = v.pipe(text(80), v.regex(/^[a-zA-Z0-9][a-zA-Z0-9_-]*$/))

const exercise = {
  prompt: text(500),
  choices: v.pipe(v.array(text(320)), v.minLength(2), v.maxLength(6)),
  answer: v.pipe(v.number(), v.integer(), v.minValue(0)),
  explanation: text(900),
}
const exerciseSchema = v.strictObject(exercise)
export type Exercise = v.InferOutput<typeof exerciseSchema>
const hasAnswer = (q: Exercise) => q.answer < q.choices.length
const distinct = (q: Exercise) =>
  new Set(q.choices.map((c) => normalize(c).toLowerCase())).size === q.choices.length

// A second way to ask about the same evidence. It cannot supply another quote,
// create a new review card, or nest more exercises.
const followUp = v.pipe(
  exerciseSchema,
  v.check(hasAnswer, 'Select a follow-up answer from the available choices.'),
  v.check(distinct, 'Follow-up choices must be distinct.'),
)
export const questionSchema = v.pipe(
  v.strictObject({
    id,
    ...exercise,
    quote: v.pipe(text(800), v.minLength(10)),
    followUp: v.optional(followUp),
  }),
  v.check((q) => hasAnswer(q), 'Select an answer from the available choices.'),
  v.check((q) => distinct(q), 'Choices must be distinct.'),
  v.check((q) => !q.followUp || normalize(q.prompt).toLowerCase() !== normalize(q.followUp.prompt).toLowerCase(),
    'Ask a different question in the follow-up.'),
)

const quizSchema = v.pipe(
  v.strictObject({
    version: v.literal(1),
    id,
    title: text(120),
    questions: v.pipe(v.array(questionSchema), v.minLength(1), v.maxLength(25)),
  }),
  v.check(
    (q) => new Set(q.questions.map((item) => item.id)).size === q.questions.length,
    'Question IDs must be distinct.',
  ),
)

export type Quiz = v.InferOutput<typeof quizSchema>
export type Question = Quiz['questions'][number]
export const sizeLimit = 512 * 1024

export function parseQuiz(input: string): Quiz {
  if (input.length > sizeLimit || new TextEncoder().encode(input).length > sizeLimit)
    throw new Error('Quiz exceeds 512 KiB.')
  let data: unknown
  try {
    data = JSON.parse(input)
  } catch {
    throw new Error('Expected a JSON quiz file.')
  }
  const result = v.safeParse(quizSchema, data, { abortEarly: true })
  if (result.success) return result.output
  const issue = result.issues[0]
  const path = issue.path?.map((x) => String(x.key)).join('.') || 'quiz'
  // Avoid including arbitrary input in public errors.
  throw new Error(
    'Check ' + path + '. ' + (issue.type === 'check' ? issue.message : 'Missing or invalid value.'),
  )
}

// Data is embedded only in a quoted HTML attribute. Never parse article content as HTML.
export function embed(quiz: Quiz, script: string) {
  const escape = (s: string) =>
    s.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
  return (
    '<script defer src="' +
    escape(script) +
    '"></script>\n<modern-quiz data-quiz="' +
    escape(JSON.stringify(quiz)) +
    '"></modern-quiz>'
  )
}
