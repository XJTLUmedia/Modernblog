import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/prisma'
import { verifyAuth } from '@/lib/auth'
import { discussion, publicComment } from '@/lib/public-comments'

async function target(postId: unknown, gardenNoteId: unknown) {
  if (!!postId === !!gardenNoteId) return null
  if (typeof postId === 'string' && postId) {
    const post = await db.post.findFirst({ where: { id: postId, published: true }, select: { id: true } })
    return post && { postId, gardenNoteId: null }
  }
  if (typeof gardenNoteId !== 'string' || !gardenNoteId) return null
  const note = await db.gardenNote.findUnique({ where: { id: gardenNoteId }, select: { id: true } })
  return note && { postId: null, gardenNoteId }
}

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams
  const thread = await target(params.get('postId'), params.get('gardenNoteId'))
  if (!thread) return NextResponse.json({ error: 'Discussion unavailable.' }, { status: 404 })
  return NextResponse.json(await db.comment.findMany({
    where: { ...thread, parentId: null }, select: discussion, orderBy: { createdAt: 'desc' },
  }))
}

export async function POST(request: NextRequest) {
  const user = await verifyAuth(request)
  if (!user) return NextResponse.json({ error: 'Sign in to comment.' }, { status: 401 })
  const body = await request.json().catch(() => null)
  const { content, postId, gardenNoteId, parentId } = body || {}
  if (typeof content !== 'string' || !content.trim() || content.length > 10000)
    return NextResponse.json({ error: 'Enter a comment of up to 10,000 characters.' }, { status: 400 })
  const thread = await target(postId, gardenNoteId)
  if (!thread) return NextResponse.json({ error: 'Discussion unavailable.' }, { status: 404 })
  if (parentId != null && (typeof parentId !== 'string' || !(await db.comment.findFirst({
    where: { ...thread, id: parentId, parentId: null }, select: { id: true },
  })))) return NextResponse.json({ error: 'Choose a comment in this discussion.' }, { status: 400 })
  const comment = await db.comment.create({
    data: { ...thread, content: content.trim(), parentId, authorId: user.id, authorName: user.name },
    select: publicComment,
  })
  return NextResponse.json(comment, { status: 201 })
}
