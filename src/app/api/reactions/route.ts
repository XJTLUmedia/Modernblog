import { NextRequest, NextResponse } from 'next/server'
import { counts, toggleReaction } from '@/lib/reactions'

export async function GET(request: NextRequest) {
  const postId = request.nextUrl.searchParams.get('postId')
  if (!postId) return NextResponse.json({ error: 'Post ID is required.' }, { status: 400 })
  return NextResponse.json(await counts(postId))
}

export const POST = (request: NextRequest) => toggleReaction(request)
