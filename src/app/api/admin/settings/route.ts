import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { verifyAdmin } from '@/lib/auth'

const where = { id: 'site-config' }
const headers = { 'Cache-Control': 'private, no-store' }
const link = z.union([z.literal(''), z.url({ protocol: /^https?$/ }).max(2048)]).nullish()
const schema = z.object({
  siteName: z.string().trim().min(1).max(160).optional(),
  siteDescription: z.string().max(3000).optional(),
  memorizationMode: z.boolean().optional(),
  activeRecall: z.boolean().optional(),
  spacedRepetition: z.boolean().optional(),
  themeColor: z.string().regex(/^#[a-f0-9]{6}$/i).optional(),
  githubUrl: link,
  twitterUrl: link,
  birthday: z.union([z.literal(''), z.iso.date(), z.iso.datetime()]).nullable()
    .transform(value => value ? new Date(value) : null).optional(),
})

export async function GET(request: NextRequest) {
  const { isAdmin } = await verifyAdmin(request)
  if (!isAdmin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers })
  const settings = await prisma.siteSettings.findUnique({ where })
  return NextResponse.json(settings ?? {
    siteName: 'ModernBlog', siteDescription: 'Articles and reading practice.',
    memorizationMode: true, activeRecall: true, spacedRepetition: true, themeColor: '#10b981',
  }, { headers })
}

export async function POST(request: NextRequest) {
  const { isAdmin } = await verifyAdmin(request)
  if (!isAdmin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers })
  const input = schema.safeParse(await request.json().catch(() => null))
  if (!input.success) return NextResponse.json({ error: 'Check the settings, links and date.' }, { status: 400, headers })
  const result = await prisma.siteSettings.upsert({
    where, update: input.data, create: { ...where, siteName: 'ModernBlog', siteDescription: 'Articles and reading practice.', ...input.data },
  })
  return NextResponse.json(result, { headers })
}
