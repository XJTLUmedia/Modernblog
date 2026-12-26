import { verifyAuth } from '@/lib/auth'
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { resolveApiKeys } from "@/lib/api-keys";

async function getCustomSearch() {
    const { google } = await import("googleapis");
    return google.customsearch("v1");
}

export async function POST(request: NextRequest) {
    try {
        const { query } = await request.json();
        const account = await verifyAuth(request)
        if (!account) return NextResponse.json({ error: 'Please sign in first.' }, { status: 401 })
        const userId = account.id

        if (!query) return NextResponse.json({ error: "Query is required" }, { status: 400 });

        const keys = await resolveApiKeys(userId, ['GOOGLE_API_KEY', 'GOOGLE_CX']);

        if (!keys.GOOGLE_API_KEY || !keys.GOOGLE_CX) {
            return NextResponse.json({ error: "Server Configuration Error: Missing Google Search Keys" }, { status: 503 });
        }

        const res = await (await getCustomSearch()).cse.list({
            cx: keys.GOOGLE_CX,
            q: query,
            auth: keys.GOOGLE_API_KEY,
            num: 5 // Top 5 results
        });

        const results = res.data.items?.map(item => ({
            title: item.title,
            link: item.link,
            snippet: item.snippet
        })) || [];

        const jsonResults = JSON.stringify(results);

        // Save to AI History
        if (userId) {
            await prisma.aIArtifact.create({
                data: {
                    userId,
                    type: 'search_result',
                    prompt: query,
                    content: jsonResults,
                    provider: 'google',
                }
            });
        }

        return NextResponse.json({ results });

    } catch {
        return NextResponse.json({ error: 'Provider request unavailable. Check your settings and retry.' }, { status: 503 })
    }
}
