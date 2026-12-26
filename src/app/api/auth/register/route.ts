import { NextRequest, NextResponse } from 'next/server'
import { Prisma } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { z } from 'zod'
import { startSession } from '@/lib/cookies'
import { passwordRule, validPassword } from '@/lib/password'
import { prisma } from '@/lib/prisma'

const registration = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
  password: z.string(),
})

export async function POST(request: NextRequest) {
  const parsed = registration.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Enter a name and valid email.' }, { status: 400 })
  const { name, email, password } = parsed.data
  if (!validPassword(password)) return NextResponse.json({ error: passwordRule }, { status: 400 })
  const conflict = () => NextResponse.json({ error: 'That address is unavailable.' }, { status: 409 })
  if (email === process.env.ADMIN_EMAIL?.toLowerCase().trim()) return conflict()
  try {
    const user = await prisma.user.create({
      data: { email, name, password: await bcrypt.hash(password, 12), role: 'subscriber' },
      select: { id: true, email: true, name: true, role: true },
    })
    const response = NextResponse.json({ success: true, user: { ...user, isAdmin: false } })
    return await startSession(request, response, user.id)
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002') return conflict()
    throw e
  }
}
