import type { TextItem } from 'pdfjs-dist/types/src/display/api'
import { normalize } from './model'
import { sourceBlocks, type Block } from './source'

type PDFLibrary = typeof import('pdfjs-dist')
let loading: Promise<PDFLibrary> | undefined

function loadScript(name: string) {
  return new Promise<void>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = new URL(name, location.href).href
    script.onload = () => resolve()
    script.onerror = () => reject(new Error('Cannot load the local PDF reader. Check that the site files are together.'))
    document.head.append(script)
  })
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

export async function pdfBlocks(file: File, signal: AbortSignal, status: (message: string) => void): Promise<Block[]> {
  if (file.size > 32 * 1024 * 1024) throw new Error('Choose a PDF up to 32 MiB or export a smaller chapter.')
  status('Opening the PDF on this device…')
  loading ??= loadLibrary().catch(error => { loading = undefined; throw error })
  const lib = await loading
  signal.throwIfAborted()
  const data = new Uint8Array(await file.arrayBuffer())
  signal.throwIfAborted()
  const task = lib.getDocument({
    data, disableFontFace: true, useSystemFonts: false, useWorkerFetch: false,
    useWasm: false, verbosity: 0,
  })
  const cancel = () => { void task.destroy().catch(() => undefined) }
  signal.addEventListener('abort', cancel, { once: true })
  const blocks: Block[] = []
  const edges = new Map<string, Set<number>>()
  let chars = 0
  try {
    const pdf = await task.promise
    if (pdf.numPages > 350) throw new RangeError('Choose a chapter of up to 350 pages.')
    let references = false
    for (let page = 1; page <= pdf.numPages; page++) {
      signal.throwIfAborted()
      status('Reading PDF page ' + page + ' of ' + pdf.numPages + '…')
      const sheet = await pdf.getPage(page)
      const content = await sheet.getTextContent()
      sheet.cleanup()
      const parts = pageText(content.items.filter((item): item is TextItem => 'str' in item))
      for (const [index, raw] of parts.entries()) {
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
        blocks.push(...sourceBlocks({ text, section: 'Page ' + page + (references ? ' · References' : ''), outside: references }))
      }
      if (location.protocol === 'file:') await new Promise(resolve => setTimeout(resolve, 0))
    }
    if (chars < 60) throw new RangeError('No readable PDF text found. For a scan, run text recognition first or paste your notes.')
    return blocks.filter(b => (edges.get(b.text)?.size ?? 0) < 2)
  } catch (error) {
    signal.throwIfAborted()
    if (error instanceof RangeError) throw error
    if (error instanceof Error && error.name === 'PasswordException')
      throw new Error('This PDF needs a password. Open it yourself and paste the text you can read.')
    throw new Error('The PDF could not be read. Try a text-based PDF or paste the relevant passages.')
  } finally {
    signal.removeEventListener('abort', cancel)
    if (!signal.aborted) await task.destroy().catch(() => undefined)
  }
}
