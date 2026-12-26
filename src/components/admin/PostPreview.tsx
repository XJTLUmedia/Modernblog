'use client'

import ReactMarkdown from 'react-markdown'
import { Button } from '@/components/ui/button'
import { PostPractice } from '@/components/PostPractice'
import { serializePractice } from './QuizField'

interface PreviewProps {
  title: string
  content: string
  questions: string
  onEdit: () => void
}

export function PostPreview({ title, content, questions, onEdit }: PreviewProps) {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-5 py-10">
      <div className="mb-8 rounded-xl border bg-muted/30 p-4 text-sm">
        <strong>Unsaved preview</strong>
        <p>The preview always shows available practice. Your site settings control whether readers see it. Answers here do not change a review schedule.</p>
      </div>
      <h1 className="mb-6 break-words text-4xl font-bold">{title.trim() || 'Untitled post'}</h1>
      <article id="post-article" className="prose prose-xl prose-stone dark:prose-invert max-w-none break-words">
        <ReactMarkdown>{content}</ReactMarkdown>
      </article>
      <PostPractice articleId="preview" stored={serializePractice(questions)} ephemeral preview />
      <Button className="mt-8" variant="outline" onClick={onEdit}>Return to editing</Button>
    </main>
  )
}
