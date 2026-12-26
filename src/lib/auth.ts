import type { NextRequest } from 'next/server'
import { sessionCookie, sessionUser } from '@/lib/cookies'

export function verifyAuth(request: NextRequest) {
  return sessionUser(request.cookies.get(sessionCookie)?.value)
}

export async function verifyAdmin(request: NextRequest) {
  const user = await verifyAuth(request)
  return { isAdmin: user?.isAdmin ?? false, userId: user?.id ?? null }
}
