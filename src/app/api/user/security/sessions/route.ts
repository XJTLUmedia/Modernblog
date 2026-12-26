import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth'
import { sessionKey } from '@/lib/cookies'
import { prisma } from '@/lib/prisma'

async function sessions(request: NextRequest, revoke: boolean) {
  const user = await verifyAuth(request)
  const current = sessionKey(request)
  if (!user || !current) return NextResponse.json({ error: 'Sign in first.' }, { status: 401 })
  const where = { userId: user.id, sessionToken: { not: current } }
  if (revoke) await prisma.session.deleteMany({ where })
  const others = await prisma.session.count({ where: { ...where, expires: { gt: new Date() } } })
  return NextResponse.json({ others }, { headers: { 'Cache-Control': 'private, no-store' } })
}

export const GET = (request: NextRequest) => sessions(request, false)
export const DELETE = (request: NextRequest) => sessions(request, true)
