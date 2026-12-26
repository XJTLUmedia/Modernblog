import { NextRequest, NextResponse } from 'next/server'
import { Prisma } from '@prisma/client'
import { verifyAuth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function counts(postId: string, db: Prisma.TransactionClient = prisma) {
  const rows = await db.reaction.groupBy({
    by: ['emoji'], where: { postId, post: { published: true } }, _count: { emoji: true },
  })
  return rows.map(r => ({ emoji: r.emoji, count: r._count.emoji }))
}

export async function toggleReaction(request: NextRequest, article?: string) {
  const user = await verifyAuth(request)
  if (!user) return NextResponse.json({ error: 'Sign in first.' }, { status: 401 })
  const body = await request.json().catch(() => null)
  const postId = article ?? body?.postId
  const emoji = body?.emoji ?? '❤️'
  if (typeof postId !== 'string' || !postId || typeof emoji !== 'string' || !emoji.trim() || emoji.length > 32)
    return NextResponse.json({ error: 'Choose a post and reaction.' }, { status: 400 })
  const key = { postId, emoji, authorId: user.id }
  try {
    const result = await prisma.$transaction(async tx => {
      const post = await tx.post.findFirst({
        where: { id: postId, published: true }, select: { updatedAt: true, revision: true },
      })
      if (!post) return null
      const removed = await tx.reaction.deleteMany({ where: key })
      if (!removed.count) await tx.reaction.create({ data: key })
      const totals = await counts(postId, tx)
      const likeCount = totals.find(r => r.emoji === '❤️')?.count ?? 0
      await tx.post.update({
        where: { id: postId, revision: post.revision, published: true },
        data: { likeCount, updatedAt: post.updatedAt },
      })
      return { reacted: !removed.count, likeCount, totals }
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable })
    if (!result) return NextResponse.json({ error: 'Post not found.' }, { status: 404 })
    return NextResponse.json(article ? { reacted: result.reacted, likeCount: result.likeCount } : result.totals)
  } catch {
    return NextResponse.json({ error: 'The reaction could not be saved. Refresh the page and retry.' }, { status: 409 })
  }
}
