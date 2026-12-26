import { NextRequest, NextResponse } from 'next/server'
import { Prisma } from '@prisma/client'
import { z } from 'zod'
import { verifyAdmin } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { encodePractice } from '@/lib/post-practice'
import { postSlug } from '@/lib/post-slug'

const requiredText = z.string().trim().min(1)
const changes = z.object({
  id: requiredText.optional(),
  revision: z.number().int().nonnegative().optional(),
  title: requiredText.optional(),
  slug: requiredText.optional(),
  content: z.string().min(1).max(500000).refine(s => !!s.trim()).optional(),
  excerpt: z.string().nullish(),
  coverImage: z.string().nullish(),
  featured: z.boolean().optional(),
  published: z.boolean().optional(),
  tags: z.array(z.union([requiredText, z.object({ name: requiredText })])).optional(),
  mnemonics: z.union([z.string(), z.array(z.string())]).nullish(),
  recallQuestions: z.unknown().optional(),
})
const details = {
  author: { select: { id: true, name: true } },
  tags: { include: { tag: true } },
} satisfies Prisma.PostInclude

const problem = (error: string, status = 400) => NextResponse.json({ error }, { status })
const conflict = () => problem('Another editor saved this post. Copy your work, reload, and merge the changes.', 409)

function mnemonicsJson(value: string | string[] | null | undefined) {
  if (!value) return null
  const items = typeof value === 'string' ? JSON.parse(value) : value
  if (!Array.isArray(items) || !items.every((s) => typeof s === 'string')) throw new Error()
  return items.length ? JSON.stringify(items) : null
}

// Both post APIs use one authorisation check, source check and atomic nested write.
export async function writePost(request: NextRequest, adminFormat: boolean) {
  const { userId, isAdmin } = await verifyAdmin(request)
  if (!userId || !isAdmin) return problem('Administrator access required.', userId ? 403 : 401)
  const creating = request.method === 'POST'
  const input = changes.safeParse(await request.json().catch(() => null))
  if (!input.success) return problem('Check the post fields. Article text must contain 1 to 500,000 characters.')
  const body = input.data
  if (!creating && !body.id) return problem('Post ID is required.')
  if (creating && (!body.title || !body.content)) return problem('Title and article text are required.')
  const previous = creating ? null : await prisma.post.findUnique({ where: { id: body.id } })
  if (!creating && !previous) return problem('Post not found.', 404)
  if (previous && body.revision !== undefined && body.revision !== previous.revision) return conflict()
  const title = body.title ?? previous!.title
  const content = body.content ?? previous!.content
  const slug = body.slug === undefined && previous ? previous.slug : postSlug(body.slug || title)
  if (!slug) return problem('Choose a slug containing a letter or number.')
  let practice: string | null
  try {
    practice = encodePractice(body.recallQuestions === undefined ? previous?.recallQuestions : body.recallQuestions, content)
  } catch (e) {
    return problem('Check the article quiz. ' + (e as Error).message)
  }
  let mnemonics: string | null
  try {
    mnemonics = body.mnemonics === undefined ? previous?.mnemonics ?? null : mnemonicsJson(body.mnemonics)
  } catch {
    return problem('Supply a list of mnemonics.')
  }
  const published = body.published ?? previous?.published ?? false
  const fields = {
    title, slug, content, published,
    publishedAt: previous?.publishedAt ?? (published ? new Date() : null),
    readingTime: Math.ceil(content.trim().split(/\s+/).length / 200),
    excerpt: body.excerpt === undefined ? undefined : body.excerpt || null,
    coverImage: body.coverImage === undefined ? undefined : body.coverImage || null,
    featured: body.featured, mnemonics, recallQuestions: practice,
    ...(previous && (previous.content !== content || previous.title !== title) ? { summary: null } : {}),
  }
  const tags = new Map<string, string>()
  for (const value of body.tags ?? []) {
    const name = typeof value === 'string' ? value : value.name
    const key = name.normalize('NFC').toLowerCase().replace(/\s+/g, '-')
    if (tags.has(key) && tags.get(key)!.toLowerCase() !== name.toLowerCase()) {
      return problem('These tags have the same URL. Choose a distinct name for each tag.')
    }
    tags.set(key, name)
  }
  const create = Array.from(tags, ([slug, name]) => ({
    tag: adminFormat
      ? { connectOrCreate: { where: { slug }, create: { slug, name, color: '#3b82f6' } } }
      : { connect: { slug } },
  }))
  try {
    const post = previous
      ? await prisma.post.update({
          where: { id: previous.id, revision: previous.revision },
          data: {
            ...fields,
            revision: { increment: 1 },
            ...(body.tags !== undefined ? { tags: { deleteMany: {}, create } } : {}),
          },
          include: details,
        })
      : await prisma.post.create({
          data: { ...fields, authorId: userId, tags: { create } }, include: details,
        })
    return adminFormat ? NextResponse.json({ success: true, post }) : NextResponse.json(post, { status: creating ? 201 : 200 })
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError) {
      if (e.code === 'P2002') return problem('A post slug or tag name is already in use.', 409)
      if (e.code === 'P2025' || e.code === 'P2018') {
        if (previous && (await prisma.post.findUnique({ where: { id: previous.id }, select: { revision: true } }))?.revision !== previous.revision)
          return conflict()
        return problem('One of the requested tags is unavailable. No changes were saved.')
      }
      if (e.code === 'P2034') return conflict()
    }
    return problem('Could not save the post. No changes were saved.', 500)
  }
}

export async function deletePost(request: NextRequest, adminFormat: boolean) {
  const { userId, isAdmin } = await verifyAdmin(request)
  if (!userId || !isAdmin) return problem('Administrator access required.', userId ? 403 : 401)
  const body = adminFormat ? await request.json().catch(() => null) : null
  const id = adminFormat ? body?.id : request.nextUrl.searchParams.get('id')
  if (typeof id !== 'string' || !id) return problem('Post ID is required.')
  const revision = body?.revision
  if (revision !== undefined && !Number.isSafeInteger(revision)) return problem('Invalid revision.')
  const deleted = await prisma.post.deleteMany({ where: { id, revision } })
  if (!deleted.count) return revision === undefined ? problem('Post not found.', 404) : conflict()
  return NextResponse.json({ success: true })
}
