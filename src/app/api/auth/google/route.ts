import { NextResponse } from 'next/server'
import { CodeChallengeMethod } from 'google-auth-library'
import { googleFlow, googleLogin } from '@/lib/google-login'
import { cookieOptions, token } from '@/lib/cookies'

export async function GET() {
  const client = googleLogin()
  if (!client) return NextResponse.json({ error: 'Google sign-in is not configured.' }, { status: 503 })
  const state = token()
  const { codeVerifier, codeChallenge } = await client.generateCodeVerifierAsync()
  const url = client.generateAuthUrl({
    scope: ['openid', 'email', 'profile'], state, prompt: 'select_account',
    code_challenge: codeChallenge, code_challenge_method: CodeChallengeMethod.S256,
  })
  const response = NextResponse.redirect(url)
  response.cookies.set(googleFlow, JSON.stringify({ state, codeVerifier }), { ...cookieOptions, maxAge: 600 })
  return response
}
