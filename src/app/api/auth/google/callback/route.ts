import { NextRequest, NextResponse } from 'next/server'
import { cookieOptions, startSession } from '@/lib/cookies'
import { googleFlow, googleLogin } from '@/lib/google-login'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  const finish = (pathname: string) => {
    const response = NextResponse.redirect(new URL(pathname, process.env.APP_ORIGIN || request.url))
    response.cookies.set(googleFlow, '', { ...cookieOptions, maxAge: 0 })
    return response
  }
  const fail = () => finish('/auth/login?error=oauth_failed')
  try {
    const client = googleLogin()
    const code = request.nextUrl.searchParams.get('code')
    const state = request.nextUrl.searchParams.get('state')
    const flow = JSON.parse(request.cookies.get(googleFlow)?.value || '{}')
    if (!client || !code || !state || flow.state !== state || !flow.codeVerifier) return fail()
    const { tokens } = await client.getToken({ code, codeVerifier: flow.codeVerifier })
    if (!tokens.id_token) return fail()
    const ticket = await client.verifyIdToken({ idToken: tokens.id_token, audience: process.env.GOOGLE_CLIENT_ID })
    const profile = ticket.getPayload()
    if (!profile?.sub || !profile.email_verified || !profile.email) return fail()
    const email = profile.email.trim().toLowerCase()
    let user = await prisma.user.findUnique({ where: { googleId: profile.sub }, select: { id: true } })
    if (!user) {
      const existing = await prisma.user.findUnique({
        where: { email }, select: { id: true, googleId: true, role: true },
      })
      // Only link an existing mailbox when Google is authoritative for that address.
      if (existing) {
        if (existing.googleId || !(email.endsWith('@gmail.com') || profile.hd)) return fail()
        const linked = await prisma.user.updateMany({
          where: { id: existing.id, googleId: null }, data: { googleId: profile.sub },
        })
        if (linked.count !== 1) return fail()
        user = { id: existing.id }
      } else {
        if (email === process.env.ADMIN_EMAIL?.trim().toLowerCase()) return fail()
        user = await prisma.user.create({
          data: { email, name: profile.name, avatar: profile.picture, googleId: profile.sub, role: 'subscriber' },
          select: { id: true },
        })
      }
    }
    return await startSession(request, finish('/'), user.id)
  } catch {
    return fail()
  }
}
