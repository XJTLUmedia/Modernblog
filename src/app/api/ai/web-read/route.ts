import { Readable } from 'node:stream'
import { NextRequest, NextResponse } from 'next/server'
import fetch from 'node-fetch'
import { useAgent as filteringAgent } from 'request-filtering-agent'
import { JSDOM, VirtualConsole } from 'jsdom'
import { Readability } from '@mozilla/readability'
import { verifyAuth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

async function loadArticle(address: string) {
  const signal = AbortSignal.timeout(12000)
  let url = new URL(address)
  for (let hop = 0; hop <= 3; hop++) {
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.port)
      throw new Error('Unsupported web address')
    const res = await fetch(url, {
      agent: filteringAgent(url.href), signal, size: 2 * 1024 * 1024, redirect: 'manual',
      headers: { Accept: 'text/html, application/xhtml+xml' },
    })
    const next = res.headers.get('location')
    if (next && [301,302,303,307,308].includes(res.status)) {
      if (res.body instanceof Readable) res.body.destroy()
      const destination = new URL(next, url)
      if (url.protocol === 'https:' && destination.protocol !== 'https:') break
      url = destination
      continue
    }
    if (!res.ok || !/^(text\/html|application\/xhtml\+xml)(;|$)/i.test(res.headers.get('content-type') || '')) {
      if (res.body instanceof Readable) res.body.destroy()
      throw new Error('Not an article')
    }
    // Scripts and resource loading stay disabled. Only return plain visible article text.
    const dom = new JSDOM(await res.text(), { url: url.href, virtualConsole: new VirtualConsole() })
    try {
      const doc = dom.window.document
      doc.querySelectorAll('script,style,form,[hidden],[aria-hidden="true"],noscript,nav,footer,aside').forEach(node => node.remove())
      const article = new Readability(doc, { maxElemsToParse: 18000, disableJSONLD: true }).parse()
      const text = article?.textContent?.replace(/\s+/g, ' ').trim().slice(0, 20000)
      if (!text) throw new Error('No readable text')
      return { title: article?.title?.trim().slice(0, 300) || url.hostname, text }
    } finally {
      dom.window.close()
    }
  }
  throw new Error('Redirect unavailable')
}

// This optional, signed-in URL import is separate from on-device quiz generation.
export async function POST(request: NextRequest) {
  const user = await verifyAuth(request)
  if (!user) return NextResponse.json({ error: 'Sign in first.' }, { status: 401 })
  const body = await request.json().catch(() => null)
  const address = body?.url
  if (typeof address !== 'string' || address.length > 4096 || !URL.canParse(address))
    return NextResponse.json({ error: 'Enter a public article URL.' }, { status: 400 })
  const article = await loadArticle(address).catch(() => null)
  if (!article) return NextResponse.json({ error: 'Could not read a public HTML article at this address.' }, { status: 422 })
  const { title, text } = article
  const content = '**' + title + '**\n\n' + text
  const url = new URL(address)
  await prisma.aIArtifact.create({
    data: { userId: user.id, type: 'web_summary', prompt: url.origin + url.pathname, content, provider: 'readability', metadata: JSON.stringify({ title }) },
  })
  return NextResponse.json({ content, title })
}
