import { prisma } from '@/lib/prisma'

export async function practiceSettings(recallQuestions?: string | null) {
  const prefs = await prisma.siteSettings.findUnique({
    where: { id: 'site-config' },
    select: { memorizationMode: true, activeRecall: true, spacedRepetition: true },
  })
  const enabled = !prefs || (prefs.memorizationMode && prefs.activeRecall)
  return {
    practiceEnabled: enabled,
    savePractice: enabled && (prefs?.spacedRepetition ?? true),
    ...(enabled && { recallQuestions }),
  }
}
