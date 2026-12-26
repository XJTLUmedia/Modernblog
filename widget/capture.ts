import { accessNotice, articleHeading, detectArticle, type Article } from './detect'
import { generateQuiz } from './generate'
import { label } from './identity'
import { findPassages } from './passages'
import { draftData } from './save-draft'
import { observePage } from './watch'

// Runs in the extension's isolated world in the one tab the reader selected.
// Keep DOM nodes in the original document. Only the local quiz tab gets the draft.
function connect(port: chrome.runtime.Port) {
  if (port.name !== 'modernblog-study' || port.sender?.id !== chrome.runtime.id ||
    port.sender.url?.split('#')[0] !== chrome.runtime.getURL('study.html')) return
  chrome.runtime.onConnect.removeListener(connect)
  clearTimeout(timeout)
  let previous = ''
  let current: Article | null = null
  let highlight: Animation | undefined
  let revision = 0
  let closed = false

  function read(manual = false) {
    if (closed) return
    try {
      const next = detectArticle()
      if (!next) throw new Error(accessNotice() || 'Waiting for readable article text. Open the full post or sign in on the right.')
      const heading = articleHeading(next)
      const signature = JSON.stringify([heading, next.blocks.map(b => [b.text, b.hints])])
      current = next
      if (signature === previous) {
        if (manual) port.postMessage({ kind: 'unchanged' })
        return
      }
      const id = 'article-' + label(heading + '|' + next.blocks[0].text)
      const quiz = generateQuiz(next.blocks, { id, title: 'From this article' })
      const draft = draftData(quiz, next.blocks)
      previous = signature
      highlight?.cancel()
      port.postMessage({ kind: 'draft', revision: ++revision, heading, count: next.blocks.length, draft })
    } catch (err) {
      current = null
      highlight?.cancel()
      previous = ''
      port.postMessage({ kind: 'waiting', message: err instanceof Error ? err.message : 'Open an article to begin.' })
    }
  }

  const stop = observePage(() => read())
  port.onDisconnect.addListener(() => {
    closed = true
    stop()
    highlight?.cancel()
    current = null
    previous = ''
  })
  port.onMessage.addListener(request => {
    if (request.kind === 'refresh') return read(true)
    if (request.kind === 'clear') return highlight?.cancel()
    if (request.kind !== 'verify' || typeof request.quote !== 'string') return
    // Check again at answer time, including during the observer's debounce period.
    read()
    const nodes = current && request.revision === revision ? current.blocks.map(b => b.node) : []
    const matches = findPassages(document.documentElement, request.quote, nodes)
    if (matches.length === 1 && request.reveal) {
      const el = matches[0]
      el.scrollIntoView({ block: 'center', behavior: 'instant' })
      highlight?.cancel()
      highlight = el.animate?.([{ backgroundColor: '#ffe283ad' }, { backgroundColor: '#ffe283ad' }], 8000)
    }
    port.postMessage({ kind: 'match', request: request.request, ok: matches.length === 1 })
  })
  read()
}

chrome.runtime.onConnect.addListener(connect)
const timeout = setTimeout(() => chrome.runtime.onConnect.removeListener(connect), 12000)
