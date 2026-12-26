import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth'

export async function GET(request: NextRequest) {
  const user = await verifyAuth(request)
  return NextResponse.json({
    authenticated: !!user, isLoggedIn: !!user, user, isAdmin: user?.isAdmin ?? false,
  }, { headers: { 'Cache-Control': 'private, no-store' } })
}
