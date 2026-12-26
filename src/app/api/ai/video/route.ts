import { verifyAuth } from '@/lib/auth'
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import Replicate from "replicate";
import { resolveApiKey } from "@/lib/api-keys";

export async function POST(request: NextRequest) {
    try {
        const { prompt } = await request.json();
        const account = await verifyAuth(request)
        if (!account) return NextResponse.json({ error: 'Please sign in first.' }, { status: 401 })
        const userId = account.id

        if (!prompt) return NextResponse.json({ error: "Prompt is required" }, { status: 400 });

        const replicateToken = await resolveApiKey(userId, 'REPLICATE_API_TOKEN');

        if (!replicateToken) {
            return NextResponse.json({ error: "Server Configuration Error: Missing Replicate Token" }, { status: 503 });
        }

        const replicate = new Replicate({ auth: replicateToken });

        // Using Zeroscope v2 XL which is text-to-video
        const videoOutput = await replicate.run(
            "anotherjesse/zeroscope-v2-xl:9f747673945c62801b13b830902c633d7b4d895f87195c632e06d9d85b1a3d35",
            {
                input: {
                    prompt: prompt,
                    num_frames: 24,
                    fps: 8,
                    width: 576,
                    height: 320
                }
            }
        );

        const videoUrl = Array.isArray(videoOutput) ? videoOutput[0] : videoOutput;

        // Save to AI History
        if (userId) {
            await prisma.aIArtifact.create({
                data: {
                    userId,
                    type: 'video',
                    prompt,
                    content: String(videoUrl),
                    provider: 'replicate',
                    metadata: JSON.stringify({ model: 'zeroscope-v2-xl' })
                }
            });
        }

        return NextResponse.json({ url: videoUrl });

    } catch {
        return NextResponse.json({ error: 'Provider request unavailable. Check your settings and retry.' }, { status: 503 })
    }
}
