import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifyAdmin } from '@/lib/auth'
import { writePost, deletePost } from '@/lib/post-writes'

// Production-ready admin blog posts API
export async function GET(request: NextRequest) {
  try {
    // Verify admin status
    const { isAdmin, userId } = await verifyAdmin(request)
    if (!userId || !isAdmin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const id = request.nextUrl.searchParams.get('id')
    const posts = await prisma.post.findMany({
      where: id ? { id } : undefined,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        title: true,
        revision: true,
        slug: true,
        excerpt: true,
        content: !!id,
        recallQuestions: !!id,
        mnemonics: !!id,
        published: true,
        readingTime: true,
        viewCount: true,
        createdAt: true,
        updatedAt: true,
        publishedAt: true,
        author: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        tags: {
          include: {
            tag: {
              select: {
                id: true,
                name: true,
                slug: true,
                color: true
              }
            }
          }
        },
        _count: {
          select: { reactions: true }
        }
      }
    })

    return NextResponse.json(posts)
  } catch (error) {
    console.error('Error fetching posts:', error)
    return NextResponse.json(
      { error: 'Failed to fetch posts' },
      { status: 500 }
    )
  }
}

export const POST = (request: NextRequest) => writePost(request, true)
export const PATCH = (request: NextRequest) => writePost(request, true)
export const DELETE = (request: NextRequest) => deletePost(request, true)
