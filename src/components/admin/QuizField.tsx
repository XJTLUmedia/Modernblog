import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

export function quizFieldValue(stored: string) {
  const value = JSON.parse(stored)
  return Array.isArray(value) ? value.join('\n') : JSON.stringify(value, null, 2)
}

export function serializePractice(value: string) {
  const trimmed = value.trim()
  if (!trimmed) return null
  if (trimmed.startsWith('{')) return trimmed
  return JSON.stringify(
    trimmed
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean),
  )
}

export function QuizField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="space-y-2">
      <Label htmlFor="recall">Article quiz</Label>
      <p className="text-xs leading-relaxed text-muted-foreground">
        <a className="underline" href="/learn/studio.html" target="_blank" rel="noopener noreferrer">
          Open the quiz editor ↗
        </a>{' '}
        for reviewed questions, or leave this field empty for automatic questions from the published article.
        Paste approved JSON here or add reflection prompts, one per line.
      </p>
      <Textarea
        id="recall"
        placeholder="Reviewed quiz JSON or one prompt per line"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="min-h-[130px] font-mono text-xs"
      />
    </div>
  )
}
