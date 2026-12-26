import type { NextRequest } from 'next/server'
import { toggleReaction } from '@/lib/reactions'

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return toggleReaction(request, (await params).id)
}
