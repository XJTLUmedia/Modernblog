import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { startSession } from '@/lib/cookies'
import bcrypt from 'bcryptjs'

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null)
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''
  const password = body?.password
  if (!email || typeof password !== 'string' || !password) {
    return NextResponse.json({ error: 'Email and password are required.' }, { status: 400 })
  }
  const user = await prisma.user.findUnique({
    where: { email }, select: { id: true, email: true, name: true, role: true, password: true },
  })
  if (!user?.password || !(await bcrypt.compare(password, user.password))) {
    return NextResponse.json({ error: 'Email or password is incorrect.' }, { status: 401 })
  }
  const { id, name, role } = user
  const response = NextResponse.json({
    success: true, user: { id, name, email, role, isAdmin: role.toLowerCase().trim() === 'admin' },
  })
  return startSession(request, response, id)
}
