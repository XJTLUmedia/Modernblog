import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { token, digest } from '@/lib/cookies'
import { emailConfigured, sendEmail } from '@/lib/email'

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null)
  const parsed = z.string().trim().toLowerCase().max(254).pipe(z.email()).safeParse(body?.email)
  if (!parsed.success) return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 })
  const origin = process.env.APP_ORIGIN
  if (!emailConfigured() || !origin || !URL.canParse(origin) || new URL(origin).protocol !== 'https:') {
    return NextResponse.json({ error: 'Password recovery is unavailable. Contact the site owner.' }, { status: 503 })
  }
  const response = NextResponse.json({ success: true, message: 'If the address is eligible, check your inbox.' })
  const secret = token()
  const resetToken = digest(secret)
  const expires = Date.now() + 60 * 60 * 1000
  // Avoid replacing a link in the first minute. Use the configured site origin, never a request header.
  const updated = await prisma.user.updateMany({
    where: {
      email: parsed.data, password: { not: null },
      OR: [{ resetTokenExpires: null }, { resetTokenExpires: { lt: new Date(expires - 60000) } }],
    },
    data: { resetToken, resetTokenExpires: new Date(expires) },
  })
  if (updated.count === 1) {
    const link = new URL('/auth/reset-password/' + secret, new URL(origin).origin)
    const delivery = await sendEmail({
      to: parsed.data, subject: 'Reset your ModernBlog password',
      content: '<p>Use this link once within an hour to <a href="' + link.href + '">reset your password</a>.</p><p>If you did not request this, ignore this email.</p>',
    })
    if (!delivery.success) {
      await prisma.user.updateMany({
        where: { resetToken, email: parsed.data }, data: { resetToken: null, resetTokenExpires: null },
      })
      console.error('Password recovery email could not be delivered.')
    }
  }
  return response
}
