import './reader'
import type { ModernQuiz } from './reader'
import { parseQuiz } from './model'
import { saveDraft } from './save-draft'

const byId = (id: string) => document.getElementById(id)!
const target = Number(location.hash.slice(1))
const state = byId('state')
const heading = byId('heading')
const practice = byId('practice')
const actions = byId('actions')
const pending = new Map<number, (value: boolean) => void>()
let port: chrome.runtime.Port | undefined
let page = ''
let connecting = false
let request = 0
let hasArticle = false
let studyTab: number | undefined

function clear(message: string) {
  practice.replaceChildren()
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

function display(data: { heading: string; count: number; draft: string; revision: number }) {
  const raw = JSON.parse(data.draft)
  const quiz = parseQuiz(JSON.stringify(raw.draft))
  const blocks = (raw.passages as string[]).map(text => ({ text }))
  const reader = document.createElement('modernblog-practice') as ModernQuiz
  reader.dataset.quiz = JSON.stringify(quiz)
  reader.setAttribute('theme', 'light')
  reader.refreshSource = refresh
  reader.onReturn = () => port?.postMessage({ kind: 'clear' })
  reader.verifySource = (quote, reveal) => new Promise(resolve => {
    if (!port || !reader.isConnected) return resolve(false)
    const nonce = ++request
    const timer = setTimeout(() => { pending.delete(nonce); resolve(false) }, 5000)
    pending.set(nonce, ok => { clearTimeout(timer); resolve(ok) })
    port.postMessage({ kind: 'verify', quote, reveal, request: nonce, revision: data.revision })
  })
  heading.textContent = data.heading || 'Article quiz'
  byId('count').textContent = 'Live · ' + data.count + ' visible passages'
  state.textContent = hasArticle ? 'Article updated. Questions refreshed.' : ''
  hasArticle = true
  practice.replaceChildren(reader)
  actions.hidden = false
  byId('save').onclick = async () => {
    if (await reader.verifySource!(quiz.questions[0].quote, false) && reader.isConnected) saveDraft(quiz, blocks)
  }
  window.scrollTo(0, 0)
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
      if (data.kind === 'draft') display(data)
      if (data.kind === 'waiting') clear(data.message)
      if (data.kind === 'unchanged') state.textContent = 'The quiz matches the current article.'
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
