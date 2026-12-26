import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { verifyAuth } from '@/lib/auth'
import { keySecret, legacyKeys, readKeys, sealKeys, supportedKey, supportedKeys } from '@/lib/api-keys'
import { prisma } from '@/lib/prisma'

const headers = { 'Cache-Control': 'private, no-store' }
const error = (error: string, status: number) => NextResponse.json({ error }, { status, headers })
const get = (id: string) => prisma.user.findUnique({ where: { id }, select: { apiKeys: true } })

export async function GET(request: NextRequest) {
  const user = await verifyAuth(request)
  if (!user) return error('Sign in first.', 401)
  const row = await get(user.id)
  if (!row) return error('Account unavailable.', 404)
  try {
    const keys = await readKeys(user.id, row.apiKeys, true)
    const masked = Object.fromEntries(supportedKeys.map(name => {
      const value = keys[name]
      return [name, value ? '••••••••' + (value.length > 8 ? value.slice(-4) : '') : '']
    }))
    return NextResponse.json(masked, { headers: {
      ...headers,
      'X-Key-Storage': keySecret() ? 'enabled' : 'disabled',
      'X-Key-Legacy': String(legacyKeys(row.apiKeys)),
      'X-Key-Saved': String(!!row.apiKeys),
    } })
  } catch {
    return error('Saved keys could not be opened. Ask the site owner to check the storage configuration.', 503)
  }
}

export async function PUT(request: NextRequest) {
  const user = await verifyAuth(request)
  if (!user) return error('Sign in first.', 401)
  if (!keySecret()) return error('Encrypted personal key storage is not configured.', 503)
  const input = z.partialRecord(supportedKey, z.string().trim().max(4096)).safeParse(await request.json().catch(() => null))
  if (!input.success) return error('Choose a supported provider and a valid key.', 400)
  const row = await get(user.id)
  if (!row) return error('Account unavailable.', 404)
  try {
    const keys = await readKeys(user.id, row.apiKeys, true)
    for (const name of supportedKeys) {
      const next = input.data[name]
      if (next === undefined) continue
      if (next.startsWith('•')) return error('Enter a new key, not its masked display value.', 400)
      if (next) keys[name] = next
      else delete keys[name]
    }
    const apiKeys = await sealKeys(user.id, keys)
    const result = await prisma.user.updateMany({ where: { id: user.id, apiKeys: row.apiKeys }, data: { apiKeys } })
    if (!result.count) return error('Your keys changed in another tab. Reload and try again.', 409)
    return NextResponse.json({ success: true }, { headers })
  } catch {
    return error('Could not update personal keys. Existing keys are unchanged.', 503)
  }
}

export async function DELETE(request: NextRequest) {
  const user = await verifyAuth(request)
  if (!user) return error('Sign in first.', 401)
  await prisma.user.update({ where: { id: user.id }, data: { apiKeys: null }, select: { id: true } })
  return NextResponse.json({ success: true }, { headers })
}
