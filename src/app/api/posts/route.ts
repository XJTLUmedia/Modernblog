import { practiceSettings } from '@/lib/practice-settings'
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifyAuth } from '@/lib/auth'
import { postSlug } from '@/lib/post-slug'
import { discussion } from '@/lib/public-comments'
import { writePost, deletePost } from '@/lib/post-writes'

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams
  const slug = params.get('slug')
  const featured = params.get('featured') === 'true'
  const tag = params.get('tag')
  const limit = params.get('limit')
  const headers = { 'Cache-Control': 'private, no-store' }
  if (slug !== null) {
    const user = await verifyAuth(request)
    const post = await prisma.post.findFirst({
      where: {
        slug: { in: [slug.trim(), postSlug(slug)] },
        ...(user?.isAdmin ? {} : { published: true }),
      },
      include: {
        author: { select: { id: true, name: true } },
        tags: { include: { tag: true } },
        comments: { where: { parentId: null }, select: discussion, orderBy: { createdAt: 'desc' } },
        reactions: { select: { emoji: true, authorId: true } },
      },
    })
    if (!post) return NextResponse.json({ error: 'Post not found.' }, { status: 404, headers })
    const { reactions, recallQuestions, ...article } = post
    const counts = new Map<string, number>()
    for (const r of reactions) counts.set(r.emoji, (counts.get(r.emoji) ?? 0) + 1)
    if (post.published) {
      const view = await prisma.post.updateMany({
        where: { id: post.id, revision: post.revision, published: true },
        data: { viewCount: { increment: 1 }, updatedAt: post.updatedAt },
      })
      if (!view.count) return NextResponse.json({ error: 'Post changed. Reload the page.' }, { status: 409, headers })
      article.viewCount++
    }
    const bookmarked = user ? !!(await prisma.bookmark.findUnique({
      where: { userId_postId: { userId: user.id, postId: post.id } }, select: { id: true },
    })) : false
    return NextResponse.json({
      ...article, ...await practiceSettings(recallQuestions), bookmarked, likeCount: counts.get('❤️') ?? 0,
      liked: reactions.some(r => r.authorId === user?.id && r.emoji === '❤️'),
      reactions: Array.from(counts, ([emoji, count]) => ({ emoji, count })),
    }, { headers })
  }
  if (limit !== null && (!/^\d+$/.test(limit) || Number(limit) < 1 || Number(limit) > 1000))
    return NextResponse.json({ error: 'Limit must be between 1 and 1000.' }, { status: 400 })
  const posts = await prisma.post.findMany({
    where: {
      published: true,
      ...(featured ? { featured: true } : {}),
      ...(tag ? { tags: { some: { tag: { slug: tag } } } } : {}),
    },
    select: {
      id: true, title: true, slug: true, excerpt: true, coverImage: true,
      readingTime: true, viewCount: true, published: true, featured: true,
      publishedAt: true, createdAt: true, updatedAt: true,
      author: { select: { id: true, name: true } }, tags: { select: { tag: true } },
    },
    orderBy: { publishedAt: 'desc' },
    take: limit === null ? undefined : Number(limit),
  })
  return NextResponse.json(posts)
}

export const POST = (request: NextRequest) => writePost(request, false)
export const PUT = (request: NextRequest) => writePost(request, false)
export const DELETE = (request: NextRequest) => deletePost(request, false)
