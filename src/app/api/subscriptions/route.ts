import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/prisma'
import { verifyAuth } from '@/lib/auth'
import { sendEmail } from '@/lib/email'
import { z } from 'zod'

const deny = () => NextResponse.json({ error: 'Sign in to manage your own subscription.' }, { status: 401 })
const notFound = () => NextResponse.json({ error: 'Subscription not found.' }, { status: 404 })

export async function GET(request: NextRequest) {
  const user = await verifyAuth(request)
  if (!user) return deny()
  const email = request.nextUrl.searchParams.get('email')?.trim().toLowerCase()
  if (email) {
    if (!user.isAdmin && user.email !== email) return notFound()
    const subscription = await db.subscription.findFirst({ where: { email, ...(user.isAdmin ? {} : { userId: user.id }) } })
    return subscription ? NextResponse.json(subscription) : notFound()
  }
  if (!user.isAdmin) return NextResponse.json({ error: 'Administrator access required.' }, { status: 403 })
  return NextResponse.json(await db.subscription.findMany({ where: { isActive: true }, orderBy: { createdAt: 'desc' } }))
}

const preferences = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),
  categories: z.array(z.string().trim().min(1).max(100)).max(50).default([]),
  frequency: z.enum(['immediate','daily','weekly','monthly']).default('immediate'),
})

export async function POST(request: NextRequest) {
  const user = await verifyAuth(request)
  if (!user) return deny()
  const parsed = preferences.safeParse(await request.json().catch(() => null))
  if (!parsed.success || parsed.data.email !== user.email)
    return NextResponse.json({ error: 'Use the email for your signed-in account and valid preferences.' }, { status: 400 })
  const { email, frequency, categories } = parsed.data
  const row = await db.subscription.findUnique({ where: { email } })
  if (row?.isActive) return NextResponse.json({ error: 'Already subscribed.' }, { status: 409 })
  const fields = { userId: user.id, frequency, categories: JSON.stringify([...new Set(categories)]), isActive: true, unsubscribedAt: null }
  const subscription = await db.subscription.upsert({ where: { email }, update: fields, create: { email, ...fields } })
  const mail = await sendEmail({ to: email, subject: 'Subscribed to ModernBlog', content: '<p>Your subscription is active.</p>' })
  return NextResponse.json({ success: true, subscription, emailSent: mail.success }, { status: 201 })
}

export async function DELETE(request: NextRequest) {
  const user = await verifyAuth(request)
  if (!user) return deny()
  const email = request.nextUrl.searchParams.get('email')?.trim().toLowerCase()
  if (!email || (!user.isAdmin && user.email !== email)) return notFound()
  const changed = await db.subscription.updateMany({
    where: { email, isActive: true, ...(user.isAdmin ? {} : { userId: user.id }) },
    data: { isActive: false, unsubscribedAt: new Date() },
  })
  if (!changed.count) return notFound()
  const mail = await sendEmail({ to: email, subject: 'Unsubscribed from ModernBlog', content: '<p>Your subscription is inactive.</p>' })
  return NextResponse.json({ success: true, emailSent: mail.success })
}
