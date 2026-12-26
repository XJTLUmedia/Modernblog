import { NextRequest, NextResponse } from 'next/server'
import sharp from 'sharp'
import { verifyAuth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

const maxBytes = 5 * 1024 * 1024
const invalid = (error: string, status = 400) => NextResponse.json({ error }, { status })

export async function POST(request: NextRequest) {
  const user = await verifyAuth(request)
  if (!user) return invalid('Sign in to update your avatar.', 401)
  if (Number(request.headers.get('content-length')) > maxBytes + 65536) return invalid('Choose an image up to 5 MB.', 413)
  const data = await request.formData().catch(() => null)
  if (!data) return invalid('Use an image file or an HTTPS image address.')
  const file = data.get('file')
  const link = data.get('avatarUrl')
  let url: string
  if (file instanceof File) {
    if (!file.size || file.size > maxBytes) return invalid('Choose an image up to 5 MB.', 413)
    try {
      const image = sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 25000000 })
      const info = await image.metadata()
      if (!['png','webp','jpeg','gif','avif','heif'].includes(info.format || '')) return invalid('Use a PNG, WebP, JPEG, AVIF or GIF image.')
      // Re-encode raster pixels without metadata. No user filenames or scripts go in public/.
      const bytes = await image.rotate().resize(256, 256, { fit: 'cover' }).webp({ quality: 82 }).toBuffer()
      url = 'data:image/webp;base64,' + bytes.toString('base64')
    } catch {
      return invalid('The image could not be read. Choose a smaller raster image.')
    }
  } else {
    if (typeof link !== 'string' || link.length > 2048 || !URL.canParse(link)) return invalid('Enter an HTTPS image address.')
    const parsed = new URL(link)
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password) return invalid('Enter an HTTPS image address without credentials.')
    url = parsed.href
  }
  await prisma.user.update({ where: { id: user.id }, data: { avatar: url }, select: { id: true } })
  return NextResponse.json({ success: true, url })
}
