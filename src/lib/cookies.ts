import { PrismaAdapter } from '@auth/prisma-adapter'
import { createHash, randomBytes } from 'node:crypto'
import type { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export const sessionCookie = 'modernblog_session'
const lifetime = 7 * 24 * 60 * 60
const legacyCookies = ['user_id', 'user_role', 'user_name', 'is_admin', 'logged_in']
const adapter = PrismaAdapter(prisma)

export const token = () => randomBytes(32).toString('base64url')
export const digest = (value: string) => createHash('sha256').update(value).digest('hex')
export const cookieOptions = {
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: process.env.NODE_ENV === 'production',
  path: '/',
}

export function sessionKey(request: NextRequest) {
  const value = request.cookies.get(sessionCookie)?.value
  return value && /^[A-Za-z0-9_-]{43}$/.test(value) ? digest(value) : null
}

export async function sessionUser(value?: string) {
  if (!value || !/^[A-Za-z0-9_-]{43}$/.test(value)) return null
  const record = await adapter.getSessionAndUser!(digest(value))
  if (!record || record.session.expires.getTime() <= Date.now()) return null
  // Auth.js returns the complete adapter user. Only pass the public identity to routes.
  const { id, email, name } = record.user
  const role = 'role' in record.user && typeof record.user.role === 'string' ? record.user.role : 'user'
  const avatar = 'avatar' in record.user && typeof record.user.avatar === 'string' ? record.user.avatar : null
  return { id, email, name: name ?? null, avatar, role, isAdmin: role.toLowerCase().trim() === 'admin' }
}

export function clearAuthCookies(response: NextResponse) {
  for (const name of [sessionCookie, ...legacyCookies]) response.cookies.delete(name)
}

export async function startSession(request: NextRequest, response: NextResponse, userId: string) {
  const previous = sessionKey(request)
  const value = token()
  const expires = new Date(Date.now() + lifetime * 1000)
  await prisma.session.deleteMany({
    where: { OR: [{ expires: { lte: new Date() } }, ...(previous ? [{ sessionToken: previous }] : [])] },
  })
  await adapter.createSession!({ sessionToken: digest(value), expires, userId })
  for (const name of legacyCookies) {
    if (request.cookies.has(name)) response.cookies.delete(name)
  }
  response.cookies.set(sessionCookie, value, { ...cookieOptions, maxAge: lifetime })
  response.headers.set('Cache-Control', 'private, no-store')
  return response
}
