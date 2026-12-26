import { createElement } from 'react'
import Script from 'next/script'
import { parseQuiz } from '../../widget/model'

/** The existing column stores either legacy prompts or a reviewed quiz. */
export function PostPractice({ stored, articleId, ephemeral, preview }: {
  stored?: string | null; articleId: string; ephemeral?: boolean; preview?: boolean
}) {
  const practice = { 'data-source': '#post-article', ...(ephemeral ? { ephemeral: true } : {}) }
  const automatic = (
    <div className="mt-12">
      <Script src="/learn/modern-quiz-auto.js" data-manual="" strategy="afterInteractive" />
      {createElement('modern-quiz-auto', { ...practice, ...(preview ? { 'data-review': '' } : { 'data-quiet': '' }), 'data-id': 'post-' + articleId })}
    </div>
  )
  if (!stored) return automatic
  let data: unknown
  try {
    data = JSON.parse(stored)
    if (!Array.isArray(data)) parseQuiz(stored)
  } catch {
    return <p role="status">{preview ? 'The quiz JSON is invalid. Check it in the quiz editor before saving.' : 'The saved practice questions are unavailable. The article is still readable.'}</p>
  }
  if (Array.isArray(data)) {
    const prompts = data.filter((x) => typeof x === 'string' && x.trim())
    if (!prompts.length) return automatic
    return (
      <section className="mt-12 rounded-2xl border p-6">
        <h2 className="text-xl font-semibold">Recall what you read</h2>
        <ol className="mt-4 list-decimal space-y-3 pl-5">
          {prompts.map((prompt, i) => (
            <li key={i}>{prompt}</li>
          ))}
        </ol>
      </section>
    )
  }
  if (!data || typeof data !== 'object') return null
  return (
    <div className="mt-12">
      <Script src="/learn/modern-quiz.js" strategy="afterInteractive" />
      {createElement('modern-quiz', { ...practice, 'data-quiz': stored })}
    </div>
  )
}
