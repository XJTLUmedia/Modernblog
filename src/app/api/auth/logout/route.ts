import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { clearAuthCookies, sessionKey } from '@/lib/cookies'

export async function POST(request: NextRequest) {
  const key = sessionKey(request)
  if (key) await prisma.session.deleteMany({ where: { sessionToken: key } })
  const response = NextResponse.json({ success: true })
  clearAuthCookies(response)
  return response
}
