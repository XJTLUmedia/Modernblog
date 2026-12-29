import type { PDFPageProxy, TextItem } from 'pdfjs-dist/types/src/display/api'
import { normalize } from './model'
import { sourceBlocks, type Block } from './source'

type PDFLibrary = typeof import('pdfjs-dist')
type Recognition = typeof import('./ocr')
type Recognizer = ReturnType<Recognition['create']>
let loading: Promise<PDFLibrary> | undefined
let recognition: Promise<Recognition> | undefined

class LocalBinaryData {
  async fetch({ kind, filename }: { kind: string; filename: string }) {
    const data = (globalThis as typeof globalThis & { ModernBlogPDFCodecs?: Record<string, string> }).ModernBlogPDFCodecs
    if (kind !== 'wasmUrl' || !data || !Object.hasOwn(data, filename)) throw new Error('Unavailable PDF resource.')
    return Uint8Array.from(atob(data[filename]), c => c.charCodeAt(0))
  }
}

function loadScript(name: string) {
  return new Promise<void>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = new URL(name, location.href).href
    script.onload = () => { script.remove(); resolve() }
    script.onerror = () => {
      script.remove()
      reject(new Error('Cannot load the local PDF reader. Check that the site files are together.'))
    }
    document.head.append(script)
  })
}

async function loadRecognition() {
  await loadScript('ocr.js')
  const lib = (globalThis as typeof globalThis & { ModernBlogOCR?: Recognition }).ModernBlogOCR
  if (!lib) throw new Error('Text recognition is unavailable.')
  return lib
}

// Some scans contain a selectable page number, watermark or short header.
// Do not rasterize ordinary short text pages just because they have few words.
function brokenLayer(text: string) {
  return /[\uFFFD\uE000-\uF8FF]{2,}|(?:\b[a-zA-Z] ){10,}|[a-zA-Z]{65,}/u.test(text)
}

async function needsRecognition(page: PDFPageProxy, text: string, lib: PDFLibrary) {
  if (brokenLayer(text)) return true
  if ((text.match(/\p{L}/gu)?.length || 0) >= 90) return false
  const operations = await page.getOperatorList().catch(() => undefined)
  if (!operations) return !text
  if (!text && operations.fnArray.length) return true
  return operations.fnArray.some((op, i) => {
    const args = operations.argsArray[i]
    if (op === lib.OPS.paintImageXObject) return args[1] * args[2] >= 100_000
    if (op === lib.OPS.paintInlineImageXObject) return args[0].width * args[0].height >= 100_000
    return false
  })
}

async function rasterize(page: PDFPageProxy, signal: AbortSignal) {
  signal.throwIfAborted()
  const { width, height } = page.getViewport({ scale: 1 })
  // Aim for 300 dpi. Limit both dimensions and total pixels on large sheets.
  const scale = Math.min(300 / 72, 4096 / Math.max(width, height), Math.sqrt(8_000_000 / (width * height)))
  const viewport = page.getViewport({ scale })
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(viewport.width)
  canvas.height = Math.ceil(viewport.height)
  const context = canvas.getContext('2d', { alpha: false, willReadFrequently: true })
  if (!context) throw new Error('Canvas unavailable.')
  const render = page.render({ canvas, viewport, background: 'white' })
  const cancel = () => render.cancel()
  signal.addEventListener('abort', cancel, { once: true })
  try {
    await render.promise
    signal.throwIfAborted()
    return context.getImageData(0, 0, canvas.width, canvas.height)
  } finally {
    signal.removeEventListener('abort', cancel)
    canvas.width = canvas.height = 0
  }
}

async function loadLibrary(): Promise<PDFLibrary> {
  // PDF.js normally runs parsing in a worker. Offline file origins may not
  // start a worker, so use PDF.js's supported main-thread fallback there.
  await loadScript('pdf.js')
  const lib = (globalThis as typeof globalThis & { pdfjsLib?: PDFLibrary }).pdfjsLib
  if (!lib) throw new Error('This browser could not start the PDF reader. Try pasting the text.')
  lib.GlobalWorkerOptions.workerSrc = new URL('pdf.worker.js', location.href).href
  if (location.protocol === 'file:') await loadScript('pdf.worker.js')
  return lib
}

function pageText(items: TextItem[]) {
  const paragraphs: string[] = []
  let text = ''
  let line = ''
  let previousY: number | undefined
  let previousHeight = 0
  const endLine = () => {
    line = normalize(line)
    if (line && text.endsWith('-') && /^[a-z]/.test(line)) text = text.slice(0, -1) + line
    else if (line) text += (text ? ' ' : '') + line
    line = ''
  }
  function paragraph() {
    endLine()
    if (text && !/^(?:page )?\d+(?:\s*\/\s*\d+)?$/i.test(text)) paragraphs.push(text)
    text = ''
  }
  for (const item of items) {
    const y = item.transform[5] as number
    const height = Math.max(item.height || 0, previousHeight, 1)
    const delta = previousY === undefined ? 0 : previousY - y
    if (delta > 1.65 * height || delta < -2 * height) paragraph()
    else if (delta > 0.65 * height) endLine()
    if (!line && text && /[.!?]$/.test(text) && text.length > 300) paragraph()
    line += item.str
    if (item.hasEOL) endLine()
    previousY = y
    if (item.height > 0) previousHeight = item.height
  }
  paragraph()
  return paragraphs
}

export async function readPDF(file: File, signal: AbortSignal, status: (message: string) => void, forceOCR = false) {
  if (file.size > 32 * 1024 * 1024) throw new Error('Choose a PDF up to 32 MiB or export a smaller chapter.')
  status('Opening the PDF on this device…')
  loading ??= loadLibrary().catch(error => { loading = undefined; throw error })
  const lib = await loading
  signal.throwIfAborted()
  const data = new Uint8Array(await file.arrayBuffer())
  signal.throwIfAborted()
  const task = lib.getDocument({
    data, disableFontFace: true, useSystemFonts: false, useWorkerFetch: false,
    BinaryDataFactory: LocalBinaryData, useWasm: true, verbosity: 0,
    canvasMaxAreaInBytes: 32_000_000, maxImageSize: 64_000_000,
  })
  const cancel = () => { void task.destroy().catch(() => undefined) }
  signal.addEventListener('abort', cancel, { once: true })
  const blocks: Block[] = []
  const edges = new Map<string, Set<number>>()
  let chars = 0
  let recognizer: Recognizer | undefined
  let recognized = 0
  const skipped: number[] = []
  let unavailable = false

  async function extract(sheet: PDFPageProxy, total: number) {
    const page = sheet.pageNumber
    const content = await sheet.getTextContent().catch(() => undefined)
    signal.throwIfAborted()
    const parts = content ? pageText(content.items.filter((item): item is TextItem => 'str' in item)) : []
    const layer = parts.join(' ')
    const original = { parts: parts.map(text => ({ text, reviewOnly: brokenLayer(text) })), scanned: false }
    if (!forceOCR && content && !await needsRecognition(sheet, layer, lib)) return original

    if (!unavailable) {
      const message = 'Recognizing English text on page ' + page + ' of ' + total
      status(message + '…')
      try {
        signal.throwIfAborted()
        recognition ??= loadRecognition().catch(error => { recognition = undefined; throw error })
        const engine = await recognition.catch(error => { unavailable = true; throw error })
        const image = await rasterize(sheet, signal)
        recognizer ??= engine.create(signal)
        let last = 0
        const result = await recognizer.read(image, value => {
          const percent = Math.min(100, Math.floor(value))
          if (percent >= last + 5 && !signal.aborted) {
            last = percent
            status(message + ' · ' + percent + '%')
          }
        })
        const text = result.map(p => p.text).join(' ')
        if (text.length >= 10 && /\p{L}{3}/u.test(text) &&
            (forceOCR || brokenLayer(layer) || text.length > layer.length)) {
          recognized++
          return { parts: result, scanned: true }
        }
      } catch {
        signal.throwIfAborted()
        // A corrupt image must not prevent recognition on subsequent pages.
        recognizer?.close()
        recognizer = undefined
      }
    }
    skipped.push(page)
    return original
  }

  try {
    const pdf = await task.promise
    if (pdf.numPages > 350) throw new RangeError('Choose a chapter of up to 350 pages.')
    let references = false
    for (let page = 1; page <= pdf.numPages; page++) {
      signal.throwIfAborted()
      status('Reading PDF page ' + page + ' of ' + pdf.numPages + '…')
      const sheet = await pdf.getPage(page)
      const { parts, scanned } = await extract(sheet, pdf.numPages).finally(() => sheet.cleanup())
      signal.throwIfAborted()
      for (const [index, { text: raw, reviewOnly }] of parts.entries()) {
        const text = raw.replace(/^(?:Abstract|abstract|ABSTRACT)(?:\s*[:.\-–—])?\s+(?=[A-Z])/, '')
        // Do not make paper titles and author names into answers. Keep
        // back matter available to students who select all page text.
        if (/^(?:\d+\.?\s+)?(?:references|bibliography|literature cited|works cited|reference list)\s*:?$/i.test(text))
          references = true
        if (/^(?:appendix|supplementary (?:material|data))\b/i.test(text)) references = false
        if (text.length < 10) continue
        chars += text.length
        if (chars > 500000) throw new RangeError('This PDF has over 500,000 characters. Export a smaller chapter.')
        if ((index === 0 || index === parts.length - 1) && text.length <= 150 && !/[.!?]$/.test(text)) {
          if (!edges.has(text)) edges.set(text, new Set())
          edges.get(text)!.add(page)
        }
        blocks.push(...sourceBlocks({ text, reviewOnly, section: 'Page ' + page + (scanned ? ' · OCR' : '') +
          (references ? ' · References' : ''), outside: references }))
      }
      if (location.protocol === 'file:') await new Promise(resolve => setTimeout(resolve, 0))
    }
    const reading = blocks.filter(b => (edges.get(b.text)?.size ?? 0) < 2)
    if (chars < 60 || !reading.length) throw new RangeError(unavailable
      ? 'Could not start local text recognition. Check that ocr.js is beside the PDF reader and reload.'
      : 'No readable PDF text found. Try a clearer, upright English scan or paste your notes.')
    return { blocks: reading, recognized, skipped }
  } catch (error) {
    signal.throwIfAborted()
    if (error instanceof RangeError) throw error
    if (error instanceof Error && error.name === 'PasswordException')
      throw new Error('This PDF needs a password. Open it yourself and paste the text you can read.')
    throw new Error('The PDF could not be read. Try a different copy or paste the relevant passages.')
  } finally {
    recognizer?.close()
    signal.removeEventListener('abort', cancel)
    if (!signal.aborted) await task.destroy().catch(() => undefined)
  }
}

export async function pdfBlocks(file: File, signal: AbortSignal, status: (message: string) => void): Promise<Block[]> {
  return (await readPDF(file, signal, status)).blocks
}
