import { CompactEncrypt, compactDecrypt } from 'jose'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'

export const supportedKeys = ['OPENAI_API_KEY', 'GOOGLE_API_KEY', 'GOOGLE_CX', 'REPLICATE_API_TOKEN'] as const
export const supportedKey = z.enum(supportedKeys)
export type ProviderKey = (typeof supportedKeys)[number]
const schema = z.record(z.string(), z.string())
const prefix = 'jwe.1.'
const encoding = new TextEncoder()

export function keySecret() {
  const value = process.env.MODERNBLOG_KEY_ENCRYPTION_SECRET
  if (!value || !/^[A-Za-z0-9_-]{43}$/.test(value)) return null
  const bytes = Buffer.from(value, 'base64url')
  return bytes.length === 32 && bytes.toString('base64url') === value ? bytes : null
}

export const legacyKeys = (stored: string | null) => !!stored && !stored.startsWith(prefix)

export async function sealKeys(userId: string, keys: Record<string, string>) {
  if (!Object.keys(keys).length) return null
  const secret = keySecret()
  if (!secret) throw new Error('Personal key storage is unavailable.')
  const data = encoding.encode(JSON.stringify({ userId, keys }))
  const encrypted = await new CompactEncrypt(data)
    .setProtectedHeader({ alg: 'dir', enc: 'A256GCM', typ: 'modernblog-keys' })
    .encrypt(secret)
  return prefix + encrypted
}

export async function readKeys(userId: string, stored: string | null, allowMigration = false): Promise<Record<string, string>> {
  if (!stored) return {}
  if (legacyKeys(stored)) {
    if (!allowMigration) throw new Error('Review your saved credentials in Settings.')
    return schema.parse(JSON.parse(stored))
  }
  const secret = keySecret()
  if (!secret) throw new Error('Personal key storage is unavailable.')
  const { plaintext, protectedHeader } = await compactDecrypt(stored.slice(prefix.length), secret, {
    keyManagementAlgorithms: ['dir'], contentEncryptionAlgorithms: ['A256GCM'],
  })
  const data = JSON.parse(new TextDecoder().decode(plaintext))
  if (protectedHeader.typ !== 'modernblog-keys' || data.userId !== userId)
    throw new Error('Could not read personal keys.')
  return schema.parse(data.keys)
}

export async function resolveApiKeys(userId: string | null | undefined, names: ProviderKey[]) {
  const result: Partial<Record<ProviderKey, string>> = {}
  if (!userId) return result
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { role: true, apiKeys: true } })
  if (!user) return result
  const stored = await readKeys(userId, user.apiKeys)
  const shared = user.role.toLowerCase().trim() === 'admin' || process.env.MODERNBLOG_SHARE_PROVIDER_KEYS === 'true'
  for (const name of names) result[name] = stored[name] || (shared ? process.env[name] : undefined)
  return result
}

export async function resolveApiKey(userId: string | null | undefined, name: ProviderKey) {
  return (await resolveApiKeys(userId, [name]))[name]
}
