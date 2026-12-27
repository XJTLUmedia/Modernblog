import { accessNotice, articleHeading, detectArticle, type Article } from './detect'
import { observePage } from './watch'
import { highlightPassage, type SourceHighlight } from './highlight'

// Runs in the extension's isolated world in the one tab the reader selected.
// Only the paired local extension tab receives text. DOM nodes stay here.
function connect(port: chrome.runtime.Port) {
  if (port.name !== 'modernblog-study' || port.sender?.id !== chrome.runtime.id ||
    port.sender.url?.split('#')[0] !== chrome.runtime.getURL('study.html')) return
  chrome.runtime.onConnect.removeListener(connect)
  clearTimeout(timeout)
  let previous = ''
  let current: Article | null = null
  let highlight: SourceHighlight | undefined
  let revision = 0
  let closed = false

  function read(manual = false) {
    if (closed) return
    try {
      const next = detectArticle(undefined, true)
      if (!next) throw new Error(accessNotice() || 'Waiting for readable article text. Open the full post or sign in on the right.')
      const heading = articleHeading(next)
      const blocks = next.blocks.map(({ text, hints, section, outside }) => ({ text, hints, section, outside }))
      const signature = JSON.stringify([heading, blocks])
      current = next
      if (signature === previous) {
        if (manual) port.postMessage({ kind: 'unchanged' })
        return
      }
      previous = signature
      highlight?.cancel()
      port.postMessage({ kind: 'reading', revision: ++revision, heading, blocks })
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
    const matches = current && request.revision === revision
      ? current.blocks.filter(b => b.text.includes(request.quote)) : []
    if (matches.length === 1 && request.reveal) {
      highlight?.cancel()
      highlight = highlightPassage(matches[0].node, request.quote)
    }
    port.postMessage({ kind: 'match', request: request.request, ok: matches.length === 1 })
  })
  read()
}

chrome.runtime.onConnect.addListener(connect)
const timeout = setTimeout(() => chrome.runtime.onConnect.removeListener(connect), 12000)
