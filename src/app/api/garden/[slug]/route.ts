import { practiceSettings } from '@/lib/practice-settings'
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params

    if (!slug) {
      return NextResponse.json({ error: 'Slug is required' }, { status: 400 })
    }

    const normalizedSlug = slug.toLowerCase().trim()

    // 1. Try fetching directly
    const note = await prisma.gardenNote.findFirst({
      where: { slug: { in: [slug.trim(), normalizedSlug] } },
      include: {
        author: {
          select: { name: true }
        },
        tags: {
          include: {
            tag: {
              select: { id: true, name: true, slug: true }
            }
          }
        }
      }
    })

    if (!note) {
      return NextResponse.json({ error: 'Note not found' }, { status: 404 })
    }

    const { recallQuestions, ...article } = note
    await prisma.gardenNote.updateMany({
      where: { id: note.id, updatedAt: note.updatedAt },
      data: { viewCount: { increment: 1 }, updatedAt: note.updatedAt },
    })
    return NextResponse.json({ ...article, ...await practiceSettings(recallQuestions) })
  } catch (error) {
    console.error('API Error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch garden note' },
      { status: 500 }
    )
  }
}
