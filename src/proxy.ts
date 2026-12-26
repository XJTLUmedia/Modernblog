import { NextResponse, type NextRequest } from 'next/server'

// Cookie-based writes come from the app itself. Non-browser clients such as the
// MCP server still authenticate at the route and may have no Origin header.
export function proxy(request: NextRequest) {
  if (!['GET', 'HEAD', 'OPTIONS'].includes(request.method)) {
    const origin = request.headers.get('origin')
    const expected = process.env.APP_ORIGIN
      ? new URL(process.env.APP_ORIGIN).origin
      : request.nextUrl.origin
    if (request.headers.get('sec-fetch-site') === 'cross-site' || (origin && origin !== expected)) {
      return NextResponse.json({ error: 'Use this site to submit changes.' }, { status: 403 })
    }
  }
  return NextResponse.next()
}

export const config = { matcher: '/api/:path*' }
