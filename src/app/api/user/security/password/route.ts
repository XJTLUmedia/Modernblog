import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { prisma } from '@/lib/prisma'
import { verifyAuth } from '@/lib/auth'
import { passwordRule, validPassword } from '@/lib/password'
import { startSession } from '@/lib/cookies'

export async function POST(request: NextRequest) {
  const account = await verifyAuth(request)
  if (!account) return NextResponse.json({ error: 'Sign in first.' }, { status: 401 })
  const { currentPassword, newPassword } = (await request.json().catch(() => null)) || {}
  if (!validPassword(newPassword)) return NextResponse.json({ error: passwordRule }, { status: 400 })
  const user = await prisma.user.findUnique({ where: { id: account.id }, select: { password: true } })
  if (!user?.password || typeof currentPassword !== 'string' || !(await bcrypt.compare(currentPassword, user.password))) {
    return NextResponse.json({ error: 'Cannot verify your current password.' }, { status: 400 })
  }
  const password = await bcrypt.hash(newPassword, 12)
  const changed = await prisma.$transaction(async (tx) => {
    const update = await tx.user.updateMany({
      where: { id: account.id, password: user.password }, data: { password, resetToken: null, resetTokenExpires: null },
    })
    if (!update.count) return false
    await tx.session.deleteMany({ where: { userId: account.id } })
    return true
  })
  if (!changed) return NextResponse.json({ error: 'Please sign in again.' }, { status: 409 })
  return startSession(request, NextResponse.json({ success: true }), account.id)
}
