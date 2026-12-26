import { z } from 'zod'
import { verifyAuth } from '@/lib/auth'
import { NextRequest, NextResponse } from 'next/server'
import { generateAIContent } from '@/lib/ai'

export async function POST(request: NextRequest) {
    try {
        const { title, content } = (await request.json().catch(() => null)) || {}
        if (typeof title !== 'string' || typeof content !== 'string' || !title.trim() || !content.trim())
            return NextResponse.json({ error: 'Title and content are required.' }, { status: 400 })
        const account = await verifyAuth(request)
        if (!account) return NextResponse.json({ error: 'Please sign in first.' }, { status: 401 })
        const userId = account.id

        const systemPrompt = `You are a "Memory Engineer". 
Create ONE high-impact mnemonic or "Memory Anchor" phrase that encapsulates the core purpose of this project.

Format: "Phrase" — Explanation.
Return ONLY a JSON array containing that one string.

Title: ${title.slice(0, 250)}
Content: ${content.slice(0, 2000)}`

        const aiResponse = await generateAIContent({
            messages: [
                { role: 'system', content: 'You are a helpful JSON assistant.' },
                { role: 'user', content: systemPrompt }
            ],
            userId,
        })

        if (aiResponse) {
            const results = z.array(z.string().trim().min(1).max(1000)).min(1).max(1).parse(JSON.parse(aiResponse))
            return NextResponse.json({ mnemonics: results })
        }
    } catch {
        // Treat malformed replies as unavailable.
    }
    return NextResponse.json({ error: 'Generation unavailable. Check your OpenAI settings and try again.' }, { status: 503 })
}
