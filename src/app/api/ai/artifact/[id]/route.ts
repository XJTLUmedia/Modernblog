import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await verifyAuth(request)
  if (!user) return NextResponse.json({ error: 'Sign in first.' }, { status: 401 })
  const { id } = await params
  const removed = await prisma.aIArtifact.deleteMany({ where: { id, ...(user.isAdmin ? {} : { userId: user.id }) } })
  if (!removed.count) return NextResponse.json({ error: 'Not found.' }, { status: 404 })
  return NextResponse.json({ success: true })
}
