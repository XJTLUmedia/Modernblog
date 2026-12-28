import './reader'
import './source-picker'
import type { ModernQuiz } from './reader'
import type { SourcePicker } from './source-picker'
import { generateSelection } from './generate'
import { label } from './identity'
import { selectedBlocks, topicsFor, type Block, type Scope } from './source'
import { saveDraft } from './save-draft'

const byId = (id: string) => document.getElementById(id)!
const target = Number(location.hash.slice(1))
const state = byId('state')
const heading = byId('heading')
const practice = byId('practice')
const actions = byId('actions')
const sources = byId('sources') as SourcePicker
const includeText = byId('full-source') as HTMLInputElement
const pending = new Map<number, (value: boolean) => void>()
let port: chrome.runtime.Port | undefined
let page = ''
let connecting = false
let request = 0
let revision = 0
let hasArticle = false
let studyTab: number | undefined
let scope: Scope = {}

function clear(message: string) {
  practice.replaceChildren()
  sources.blocks = []
  sources.applyScope = undefined
  sources.quiz = undefined
  includeText.checked = false
  actions.hidden = true
  byId('save').onclick = null
  byId('count').textContent = 'Article reader'
  heading.textContent = 'Article quiz'
  state.textContent = message
  for (const resolve of pending.values()) resolve(false)
  pending.clear()
}

function disconnect(message: string) {
  const old = port
  port = undefined
  old?.disconnect()
  clear(message)
}

function refresh() {
  if (!port) void attach()
  else port.postMessage({ kind: 'refresh' })
}

function verify(quote: string, reveal: boolean, version: number): Promise<boolean> {
  return new Promise(resolve => {
    if (!port) return resolve(false)
    const nonce = ++request
    const timer = setTimeout(() => { pending.delete(nonce); resolve(false) }, 5000)
    pending.set(nonce, ok => { clearTimeout(timer); resolve(ok) })
    port.postMessage({ kind: 'verify', quote, reveal, request: nonce, revision: version })
  })
}

function display(data: { heading: string; blocks: Block[]; revision: number }, manual = false) {
  revision = data.revision
  const { blocks } = data
  const selected = selectedBlocks(blocks, scope)
  const id = 'article-' + label(data.heading + '|' + (selected[0]?.text || ''))
  heading.textContent = data.heading || 'Article quiz'
  byId('count').textContent = 'Live · ' + blocks.length + ' visible passages'
  sources.blocks = blocks
  sources.scope = scope
  sources.applyScope = next => {
    scope = next
    includeText.checked = false
    port?.postMessage({ kind: 'clear' })
    return display(data, true)
  }
  let quiz
  try {
    quiz = generateSelection(blocks, scope, id, 'From this article')
  } catch (err) {
    sources.quiz = undefined
    practice.replaceChildren()
    actions.hidden = true
    byId('save').onclick = null
    state.textContent = err instanceof Error ? err.message : 'Choose more passages to generate a quiz.'
    return false
  }
  sources.quiz = quiz
  const current = practice.querySelector<ModernQuiz>('modernblog-practice')
  const serialized = JSON.stringify(quiz)
  const reader = current?.dataset.quiz === serialized
    ? current : document.createElement('modernblog-practice') as ModernQuiz
  if (current !== reader) reader.dataset.quiz = serialized
  reader.topics = topicsFor(quiz, selected)
  reader.setAttribute('theme', 'light')
  reader.refreshSource = refresh
  reader.onReturn = () => port?.postMessage({ kind: 'clear' })
  reader.verifySource = async (quote, reveal) => {
    if (!reader.isConnected) return false
    const before = revision
    const ok = await verify(quote, reveal, before)
    // An unrelated edit can advance the revision during a check. Only the
    // identical quiz retains its reader. Verify once more against the new DOM.
    if (!ok && reader.isConnected && before !== revision)
      return verify(quote, reveal, revision)
    return ok && reader.isConnected
  }
  if (current !== reader) {
    includeText.checked = false
    state.textContent = hasArticle && !manual ? 'Article updated. Questions refreshed.' : ''
    hasArticle = true
    practice.replaceChildren(reader)
    if (!manual) window.scrollTo(0, 0)
  }
  actions.hidden = false
  byId('save').onclick = async () => {
    if (await verify(quiz.questions[0].quote, false, data.revision) && reader.isConnected && data.revision === revision)
      saveDraft(quiz, selected, includeText.checked)
    else if (port && sources.quiz)
      state.textContent = 'The page changed. Check the selection and save again.'
  }
  return true
}

async function paired() {
  const [self, source] = await Promise.all([chrome.tabs.getCurrent(), chrome.tabs.get(target)])
  studyTab = self?.id
  return self && self.windowId === source.windowId && (self.splitViewId ?? -1) >= 0 &&
    self.splitViewId === source.splitViewId ? source : undefined
}

const selectArticle = 'Open your article and click the ModernBlog extension there to start a new quiz.'
async function attach() {
  if (connecting || port || !Number.isSafeInteger(target) || target <= 0) return
  connecting = true
  try {
    const source = await paired()
    if (!source?.url || !/^https?:\/\//.test(source.url)) return clear(selectArticle)
    const url = new URL(source.url)
    const current = url.origin + url.pathname
    if (page && page !== current) return clear('The article tab has navigated away. ' + selectArticle)
    page = current
    await chrome.scripting.executeScript({ target: { tabId: target }, injectImmediately: true, files: ['capture.js'] })
    const connection = chrome.tabs.connect(target, { name: 'modernblog-study', frameId: 0 })
    port = connection
    connection.onDisconnect.addListener(() => {
      void chrome.runtime.lastError
      if (port !== connection) return
      port = undefined
      clear('The page changed. Waiting for the article to finish loading. If needed, click Refresh.')
    })
    connection.onMessage.addListener(data => {
      if (port !== connection) return
      if (data.kind === 'reading') display(data)
      if (data.kind === 'waiting') clear(data.message)
      if (data.kind === 'unchanged' && sources.quiz) state.textContent = 'The quiz matches the current article.'
      if (data.kind === 'match') {
        pending.get(data.request)?.(data.ok)
        pending.delete(data.request)
      }
    })
  } catch {
    disconnect('The browser could not read this tab. ' + selectArticle)
  } finally {
    connecting = false
  }
}

chrome.tabs.onUpdated.addListener((id, changes) => {
  if (id !== target && id !== studyTab) return
  if ('splitViewId' in changes) {
    void paired().then(source => {
      if (!source) disconnect('Split view ended. ' + selectArticle)
    }).catch(() => disconnect(selectArticle))
  }
  if (id === target && changes.status === 'complete' && !port) void attach()
})
chrome.tabs.onRemoved.addListener(id => {
  if (id === target) disconnect('The article tab closed. ' + selectArticle)
})
chrome.runtime.onMessage.addListener((message, sender, respond) => {
  if (sender.id === chrome.runtime.id && message?.kind === 'refresh-study' && message.target === target) {
    // A fresh click on the paired article explicitly grants access again
    // after a sign-in redirect or navigation to a different article.
    if (!port) page = ''
    refresh()
    respond(true)
  }
})
byId('close').onclick = () => window.close()
byId('refresh').onclick = refresh
window.addEventListener('pagehide', () => disconnect(''))
void attach()
