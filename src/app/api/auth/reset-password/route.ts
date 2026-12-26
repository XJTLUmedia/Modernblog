import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { clearAuthCookies, digest } from '@/lib/cookies'
import { passwordRule, validPassword } from '@/lib/password'
import bcrypt from 'bcryptjs'

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null)
  const { token, password, confirmPassword } = body || {}
  const invalid = () => NextResponse.json({ error: 'This recovery link is invalid or expired.' }, { status: 400 })
  if (typeof token !== 'string' || !/^[a-zA-Z0-9_-]{43}$/.test(token)) return invalid()
  if (!validPassword(password)) return NextResponse.json({ error: passwordRule }, { status: 400 })
  if (password !== confirmPassword) return NextResponse.json({ error: 'Passwords do not match.' }, { status: 400 })
  const resetToken = digest(token)
  const user = await prisma.user.findFirst({
    where: { resetToken, resetTokenExpires: { gt: new Date() } }, select: { id: true },
  })
  if (!user) return invalid()
  const hashed = await bcrypt.hash(password, 12)
  const changed = await prisma.$transaction(async (tx) => {
    const update = await tx.user.updateMany({
      where: { id: user.id, resetToken, resetTokenExpires: { gt: new Date() } },
      data: { password: hashed, resetToken: null, resetTokenExpires: null },
    })
    if (update.count !== 1) return false
    await tx.session.deleteMany({ where: { userId: user.id } })
    return true
  })
  if (!changed) return invalid()
  const response = NextResponse.json({ success: true, message: 'Password updated. Sign in again.' })
  clearAuthCookies(response)
  return response
}
