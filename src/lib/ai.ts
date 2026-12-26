import OpenAI from 'openai'
import { resolveApiKey } from '@/lib/api-keys'

interface AICompletionOptions {
    messages: { role: 'user' | 'assistant' | 'system'; content: string }[]
    limit?: number
    userId?: string
}

export async function generateAIContent({ userId, messages }: AICompletionOptions): Promise<string | null> {
  if (!userId) return null
  try {
    const apiKey = await resolveApiKey(userId, 'OPENAI_API_KEY')
    if (!apiKey) return null
    const client = new OpenAI({ apiKey, baseURL: 'https://api.openai.com/v1', maxRetries: 0, timeout: 25_000 })
    const result = await client.chat.completions.create({
      model: process.env.MODERNBLOG_AI_MODEL || 'gpt-4o-mini', messages, store: false,
    })
    return result.choices[0]?.message.content?.trim() || null
  } catch {
    // Never forward prompts to an alternate provider or log provider responses.
    return null
  }
}

export function calculateRelevance(query: string, item: { title: string; content?: string; description?: string }): number {
    const q = query.toLowerCase()
    const title = item.title.toLowerCase()
    const body = (item.content || item.description || '').toLowerCase()

    let score = 0

    // Title match (high weight)
    if (title.includes(q)) score += 0.8

    // Body match (medium weight)
    if (body.includes(q)) score += 0.4

    // Partial matches
    const words = q.split(/\s+/)
    words.forEach(word => {
        if (word.length < 3) return
        if (title.includes(word)) score += 0.2
        if (body.includes(word)) score += 0.1
    })

    return Math.min(score, 1.0)
}
