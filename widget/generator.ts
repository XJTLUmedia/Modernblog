import { splitReader } from './split-reader'
import './source-picker'
import type { SourcePicker } from './source-picker'
import { generateSelection } from './generate'
import { label as fingerprint } from './identity'
import { selectedBlocks, type Block, type Scope } from './source'
import type { Quiz } from './model'
import { fileReading, ImportError, textReading, type Reading } from './import-article'
import { draftData, saveDraft } from './save-draft'
import { articleURL, canShare, webReading } from './web-article'

const byId = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const form = byId<HTMLFormElement>('generate-form')
const address = byId<HTMLInputElement>('article-url')
const text = byId<HTMLTextAreaElement>('article-input')
const picker = byId<HTMLInputElement>('article-file')
const allowReader = byId<HTMLInputElement>('allow-reader')
const retry = byId<HTMLButtonElement>('use-reader')
const recovery = byId('recovery')
const source = byId<HTMLAnchorElement>('original-article')
const editLink = byId<HTMLAnchorElement>('edit-import')
const openPage = byId<HTMLAnchorElement>('open-page')
const imported = byId('imported')
const sample = byId('sample-lesson')
const visit = byId<HTMLAnchorElement>('visit-source')
let endSplit: (() => void) | undefined
const cancel = byId('cancel-load')
const submit = byId<HTMLButtonElement>('make-quiz')
const includeText = byId<HTMLInputElement>('full-source')
const remember = byId<HTMLInputElement>('remember')
let job: AbortController | undefined
let mode: 'url' | 'text' = 'url'

function status(message: string, kind = 'info') {
  const note = byId('gen-status')
  note.dataset.kind = kind
  note.textContent = message
}

function busy(value: boolean) {
  submit.disabled = value
  cancel.hidden = !value
  form.setAttribute('aria-busy', String(value))
}

function resetRequest(message = '') {
  job?.abort()
  job = undefined
  busy(false)
  recovery.hidden = true
  openPage.removeAttribute('href')
  status(message)
}

function switchTo(next: typeof mode) {
  resetRequest()
  mode = next
  byId('url-mode').setAttribute('aria-pressed', String(next === 'url'))
  byId('text-mode').setAttribute('aria-pressed', String(next === 'text'))
  byId('url-panel').hidden = byId('link-options').hidden = next !== 'url'
  byId('text-panel').hidden = byId('text-policy').hidden = next !== 'text'
  const field = next === 'url' ? address : text
  field.focus()
}

function resetResult() {
  endSplit?.()
  endSplit = undefined
  imported.hidden = true
  byId('web-sources').replaceChildren()
  includeText.checked = false
  byId('web-quiz').replaceChildren()
  byId('web-passages').replaceChildren()
  byId('save-import').onclick = null
  editLink.onclick = null
  editLink.href = 'studio.html'
  source.removeAttribute('href')
  byId('import-title').textContent = byId('gen-credits').textContent = ''
  sample.hidden = false
}

function draftActions(quiz: Quiz, blocks: Block[]) {
  byId('save-import').onclick = () => saveDraft(quiz, blocks, includeText.checked)
  if (typeof BroadcastChannel === 'function' && /^https?:$/.test(location.protocol)) {
    editLink.textContent = 'Edit this quiz ↗'
    editLink.onclick = () => {
      // Only a random, short-lived channel name goes into the fragment. The draft never goes into a URL.
      const nonce = Array.from(crypto.getRandomValues(new Uint8Array(16)), n => n.toString(16).padStart(2, '0')).join('')
      const channel = new BroadcastChannel('modernblog-draft-' + nonce)
      const data = draftData(quiz, blocks, includeText.checked)
      const timer = setTimeout(() => channel.close(), 30000)
      channel.onmessage = event => {
        if (event.origin !== location.origin || event.data !== 'ready') return
        channel.postMessage(data)
        channel.close()
        clearTimeout(timer)
      }
      editLink.href = 'studio.html#draft-' + nonce
      setTimeout(() => { editLink.href = 'studio.html' }, 0)
    }
  } else {
    editLink.textContent = 'Open editor for a saved draft ↗'
  }
}

function show(article: Reading, url?: URL) {
  const saveProgress = remember.checked
  byId('review-policy').textContent = saveProgress
    ? 'Reopen this draft or generate the same questions here to resume your reviews.'
    : 'Session only. Leaving this quiz clears its score and review dates.'
  const sources = document.createElement('modernblog-sources') as SourcePicker
  sources.blocks = article.blocks
  sources.snapshot = !!article.draft
  const credits = byId('gen-credits')
  byId('import-title').textContent = article.title
  source.hidden = !url
  if (url) {
    source.href = article.answerId ? 'https://stackoverflow.com/a/' + article.answerId : url.href
    source.textContent = article.answerId ? 'Read this answer on Stack Overflow ↗' : 'Open original article ↗'
  }
  const renderQuiz = (scope: Scope, saved?: Quiz) => {
    const blocks = selectedBlocks(article.blocks, scope)
    sources.scope = scope
    includeText.checked = false
    byId('reading-label').textContent = scope.passages === 'page' ? article.draft ? 'Saved passages' : 'Whole page' :
      scope.passages ? 'Selected passages' : 'Article'
    const reading = document.createDocumentFragment()
    for (const [i, block] of blocks.entries()) {
      if (block.section && block.section !== blocks[i - 1]?.section && block.section !== article.title) {
        const h = document.createElement('h3')
        h.textContent = block.section
        reading.append(h)
      }
      const p = document.createElement('p')
      p.textContent = block.text
      reading.append(p)
    }
    byId('web-passages').replaceChildren(reading)
    byId('web-passages').scrollTop = 0
    byId('quiz-side').scrollTop = 0
    credits.textContent = [article.via, url?.hostname].filter(Boolean).join(' · ')
    try {
      const quiz = saved ?? generateSelection(article.blocks, scope)
      const count = quiz.questions.length
      const label = count + (count === 1 ? ' question' : ' questions')
      sources.quiz = quiz
      credits.textContent += ' · ' + label
      const widget = document.createElement('modern-quiz')
      widget.setAttribute('theme', 'light')
      if (!saveProgress) widget.setAttribute('ephemeral', '')
      widget.dataset.source = '#web-passages'
      // Imports cannot choose a publisher's storage key. Reopening the same
      // draft restores its score without storing any of the imported text.
      const id = 'import-' + fingerprint(JSON.stringify(quiz.questions))
      widget.dataset.quiz = JSON.stringify({ ...quiz, id })
      byId('web-quiz').replaceChildren(widget)
      byId('draft-actions').hidden = false
      draftActions(quiz, blocks)
      status((saved ? 'Opened ' : 'Generated ') + label + ' from ' + article.title + '.')
      return true
    } catch (err) {
      sources.quiz = undefined
      byId('draft-actions').hidden = true
      byId('save-import').onclick = editLink.onclick = null
      const warning = document.createElement('p')
      warning.setAttribute('role', 'alert')
      warning.textContent = err instanceof Error ? err.message : 'Choose more passages to generate questions.'
      byId('web-quiz').replaceChildren(warning)
      status(warning.textContent, 'error')
      return false
    }
  }
  sources.applyScope = renderQuiz
  byId('web-sources').replaceChildren(sources)
  renderQuiz(article.draft ? { passages: 'page' } : {}, article.draft)
  sample.hidden = true
  imported.hidden = false
  endSplit = splitReader(byId('quiz-side'), byId('reading-side'))
  credits.tabIndex = -1
  credits.focus({ preventScroll: true })
  imported.scrollIntoView({ block: 'start' })
}

async function run(file?: File, readerOnly = false) {
  resetRequest()
  resetResult()
  const current = new AbortController()
  const signal = current.signal
  job = current
  busy(true)
  let url: URL | undefined
  const sharing = readerOnly || allowReader.checked
  try {
    let article: Reading
    if (file) {
      status('Opening the file in your browser…')
      article = await fileReading(file)
    } else if (mode === 'text') {
      article = textReading(text.value, 'Pasted article', 'Pasted text')
    } else {
      updateVisit()
      url = articleURL(address.value)
      article = await webReading(url, signal, status, readerOnly ? 'reader' : sharing ? 'optional' : 'local')
    }
    if (!signal.aborted) show(article, url)
  } catch (err) {
    if (signal.aborted) return
    const report = err instanceof ImportError || (err instanceof Error && err.message.startsWith('No reliable questions'))
    const problem = report ? err.message : 'Unable to read this article. Choose a page with several paragraphs of text.'
    status(!url && err instanceof ImportError && err.retryReader ? 'Choose an article with more readable text.' : problem, 'error')
    if (url) {
      recovery.hidden = false
      openPage.href = url.href
      retry.hidden = sharing || !canShare(url) || !(err instanceof ImportError && err.retryReader)
    } else if (!file) {
      const field = mode === 'url' ? address : text
      field.focus()
    }
  } finally {
    if (job === current) {
      job = undefined
      busy(false)
    }
  }
}

form.onsubmit = event => {
  event.preventDefault()
  void run()
}
byId('url-mode').onclick = () => switchTo('url')
byId('text-mode').onclick = byId('use-text').onclick = () => switchTo('text')
byId('file-mode').onclick = () => picker.click()
picker.onchange = () => {
  const file = picker.files?.[0]
  picker.value = ''
  if (file) void run(file)
}
cancel.onclick = () => resetRequest('Import cancelled.')
function updateVisit() {
  visit.hidden = true
  visit.removeAttribute('href')
  try {
    visit.href = articleURL(address.value).href
    visit.hidden = false
  } catch { /* An incomplete address is normal during typing. */ }
}
address.oninput = () => { resetRequest(); updateVisit() }
allowReader.onchange = () => {
  if (job) resetRequest('Import cancelled. Generate again with the new setting.')
}
text.oninput = event => {
  resetRequest()
  if ((event as InputEvent).inputType === 'insertFromPaste' && text.value.trim()) void run()
}
for (const button of document.querySelectorAll<HTMLButtonElement>('.gen-sources button[data-url]')) {
  button.onclick = () => {
    address.value = button.dataset.url!
    void run()
  }
}
retry.onclick = () => void run(undefined, true)
byId('restore-lesson').onclick = () => {
  resetRequest()
  resetResult()
  form.reset()
  updateVisit()
  switchTo('url')
  byId('install').scrollIntoView({ block: 'start' })
}
window.addEventListener('pagehide', () => { if (job) resetRequest() })
