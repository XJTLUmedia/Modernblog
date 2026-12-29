import { gunzipSync } from 'fflate'
import { layoutFlags, OCRClient, supportsFastBuild, type TextItem } from 'tesseract-wasm'
import { normalize } from './model'

declare const __OCR_WORKER__: string
declare const __OCR_WASM__: string
declare const __OCR_FALLBACK__: string
declare const __OCR_ENGLISH__: string

function unpack(base64: string) {
  const raw = atob(base64)
  const bytes = new Uint8Array(raw.length)
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i)
  return gunzipSync(bytes)
}

// Keep all the recovered prose visible. Separate uncertain sentences from
// eligible ones so a missed name or number cannot become a quiz option.
type Recognized = { text: string; reviewOnly?: boolean }
type Word = { start: number; confidence: number; numeric: boolean }

function paragraphs(words: TextItem[]) {
  const parts: Recognized[] = []
  const segmenter = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter('en', { granularity: 'sentence' }) : undefined
  let paragraph = ''
  let scores: Word[] = []
  let previous: TextItem | undefined

  function end() {
    if (paragraph && !/^(?:page )?\d+(?:\s*\/\s*\d+)?$/i.test(paragraph)) {
      const sentences = segmenter?.segment(paragraph) ?? [{ segment: paragraph, index: 0 }]
      let part: Recognized | undefined
      let cursor = 0
      for (const { segment, index } of sentences) {
        const start = cursor
        let total = 0
        let weak = false
        while (cursor < scores.length && scores[cursor].start < index + segment.length) {
          const { confidence, numeric } = scores[cursor++]
          total += confidence
          if (confidence < (numeric ? 0.86 : 0.72)) weak = true
        }
        // Tesseract scores are quality signals, not calibrated probabilities.
        const reviewOnly = weak || start === cursor || total < 0.9 * (cursor - start)
        if (!part || part.reviewOnly !== reviewOnly) {
          part = { text: segment.trim(), reviewOnly }
          parts.push(part)
        } else part.text += ' ' + segment.trim()
      }
    }
    paragraph = ''
    scores = []
  }
  for (const word of words) {
    const text = normalize(word.text)
    if (!text) continue
    const lineStart = !!(word.flags & layoutFlags.StartOfLine)
    if (lineStart && previous) {
      const { top, bottom, left } = word.rect
      const prior = previous.rect
      const height = Math.max(1, bottom - top, prior.bottom - prior.top)
      if (top + height < prior.top || top - prior.bottom > height ||
          (/[.!?]["”’]?$/.test(paragraph) && (left - prior.left > height || paragraph.length > 300)) ||
          (paragraph.length < 80 && prior.bottom - prior.top > 1.6 * (bottom - top))) end()
    }
    if (lineStart && paragraph.endsWith('-') && /^[a-z]/.test(text)) paragraph = paragraph.slice(0, -1)
    else if (paragraph) paragraph += ' '
    scores.push({ start: paragraph.length, confidence: word.confidence, numeric: /\d/.test(text) })
    paragraph += text
    if (lineStart || !previous) previous = word
  }
  end()
  // On a badly degraded page the engine can be confident about individual
  // misspellings. Require at least half of the page's text to pass together.
  const balance = parts.reduce((sum, part) => sum + (part.reviewOnly ? -1 : 1) * part.text.length, 0)
  if (balance < 0) for (const part of parts) part.reviewOnly = true
  return parts
}

// One worker per import. Terminating a worker does not settle outstanding
// Comlink requests, so cancellation must also release the caller immediately.
export function create(signal: AbortSignal) {
  signal.throwIfAborted()
  const url = URL.createObjectURL(new Blob([__OCR_WORKER__], { type: 'text/javascript' }))
  let client: OCRClient
  let fail: (error: Error) => void
  const stopped = new Promise<never>((_, reject) => { fail = reject })
  const abort = () => fail(signal.reason)
  try {
    client = new OCRClient({
      wasmBinary: unpack(supportsFastBuild() ? __OCR_WASM__ : __OCR_FALLBACK__),
      workerURL: url,
      createWorker: src => {
        const worker = new Worker(src)
        worker.onerror = () => fail(new Error('Text recognition could not start.'))
        return worker
      },
    })
  } finally {
    URL.revokeObjectURL(url)
  }
  signal.addEventListener('abort', abort, { once: true })
  let ready = false
  return {
    async read(image: ImageData, progress: (value: number) => void) {
      signal.throwIfAborted()
      if (!ready) {
        await Promise.race([client.loadModel(unpack(__OCR_ENGLISH__).buffer as ArrayBuffer), stopped])
        ready = true
      }
      await Promise.race([client.loadImage(image), stopped])
      const words = await Promise.race([client.getTextBoxes('word', progress), stopped])
      await Promise.race([client.clearImage(), stopped])
      return paragraphs(words)
    },
    close() {
      signal.removeEventListener('abort', abort)
      void client.destroy()
    },
  }
}
