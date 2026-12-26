import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth'
import { markdownBlocks } from '../../../../../widget/markdown'
import { generateQuiz } from '../../../../../widget/generate'

export async function POST(request: NextRequest) {
  if (!await verifyAuth(request)) return NextResponse.json({ error: 'Sign in first.' }, { status: 401 })
  const { title, content } = (await request.json().catch(() => null)) || {}
  if (typeof content !== 'string' || !content.trim() || content.length > 500_000)
    return NextResponse.json({ error: 'Supply an article of up to 500,000 characters.' }, { status: 400 })
  try {
    const draft = generateQuiz(markdownBlocks(content), {
      title: typeof title === 'string' ? title.trim().slice(0, 120) || undefined : undefined,
    })
    return NextResponse.json({ questions: draft.questions.map(q => q.prompt), draft },
      { headers: { 'Cache-Control': 'private, no-store' } })
  } catch {
    return NextResponse.json({
      error: 'Could not link a question to a unique passage. Choose an article with several distinct concepts.',
    }, { status: 422 })
  }
}
