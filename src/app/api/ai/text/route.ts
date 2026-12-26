import { verifyAuth } from '@/lib/auth'
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import OpenAI from "openai";
import { resolveApiKey } from "@/lib/api-keys";

export async function POST(request: NextRequest) {
    try {
        const { prompt, context } = await request.json();
        const account = await verifyAuth(request)
        if (!account) return NextResponse.json({ error: 'Please sign in first.' }, { status: 401 })
        const userId = account.id

        if (!prompt) return NextResponse.json({ error: "Prompt is required" }, { status: 400 });

        const openaiKey = await resolveApiKey(userId, 'OPENAI_API_KEY');

        if (!openaiKey) {
            return NextResponse.json({ error: "No OpenAI API key available. Please configure your key in Settings → API Keys." }, { status: 503 });
        }

        const openai = new OpenAI({ apiKey: openaiKey, baseURL: 'https://api.openai.com/v1', maxRetries: 0, timeout: 60_000 });

        const systemPrompt = "You are a helpful AI assistant for a personal blog. Generate content in Markdown format.";
        const fullPrompt = context ? `Context:\n${context}\n\nTask: ${prompt}` : prompt;

        const response = await openai.chat.completions.create({
            model: "gpt-4o",
            messages: [
                { role: "system", content: systemPrompt },
                { role: "user", content: fullPrompt }
            ],
            temperature: 0.7,
            store: false,
        });

        const generatedText = response.choices[0].message.content || "";

        if (!generatedText) throw new Error("No text generated");

        // Save to AI History (DB)
        if (userId) {
            await prisma.aIArtifact.create({
                data: {
                    userId: userId,
                    type: 'text',
                    prompt,
                    content: generatedText,
                    provider: 'openai',
                    metadata: JSON.stringify({ model: 'gpt-4o' })
                }
            });
        }

        return NextResponse.json({ content: generatedText });
    } catch {
        return NextResponse.json({ error: 'Provider request unavailable. Check your settings and retry.' }, { status: 503 })
    }
}
