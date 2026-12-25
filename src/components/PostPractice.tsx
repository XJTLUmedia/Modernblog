import { createElement } from 'react'
import Script from 'next/script'

/** The existing column stores either legacy prompts or a reviewed quiz. */
export function PostPractice({ stored }: { stored?: string | null }) {
  if (!stored) {
    return (
      <div className="mt-12">
        <Script src="/learn/modern-quiz-auto.js" data-manual="" strategy="afterInteractive" />
        {createElement('modern-quiz-auto', { 'data-source': '#post-article', 'data-quiet': '' })}
      </div>
    )
  }
  let data: unknown
  try {
    data = JSON.parse(stored)
  } catch {
    return null
  }
  if (Array.isArray(data)) {
    const prompts = data.filter((x) => typeof x === 'string' && x.trim())
    if (!prompts.length) return null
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
      {createElement('modern-quiz', { 'data-quiz': stored })}
    </div>
  )
}
