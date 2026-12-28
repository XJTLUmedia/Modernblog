import { splitReader } from './split-reader'
import { html, nothing, render } from 'lit'
import './source-picker'
import type { SourcePicker } from './source-picker'
import { generateSelection } from './generate'
import { Library, importId, type StudySession } from './library'
import type { ExamStep, ModernQuiz } from './reader'
import { selectedBlocks, topicsFor, type Block, type Scope } from './source'
import { normalize, parseQuiz, type Quiz } from './model'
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
const readingToggle = byId<HTMLButtonElement>('reading-toggle')
const passages = byId('web-passages')
function foldReading(fold: boolean) {
  passages.hidden = fold
  byId('reading-notice').hidden = !fold
  readingToggle.textContent = fold ? 'Show reading' : 'Hide reading'
  readingToggle.setAttribute('aria-expanded', String(!fold))
}
readingToggle.onclick = () => foldReading(!passages.hidden)
function examNavigator(items: ExamStep[]) {
  const answered = items.filter(item => item.answered).length
  const unsure = items.filter(item => item.unsure).length
  render(items.length ? html`<section aria-label="Exam progress">
    <h3>Exam progress</h3>
    <p role="status">${answered} of ${items.length} answered · ${items.length - answered} blank · ${unsure} unsure</p>
    <p>Choose a question to go back or skip ahead.</p>
    <div class="jump-grid">
      ${items.map((step, i) => html`<button type="button" aria-current=${step.current ? 'step' : nothing}
        @click=${step.go} class=${step.unsure ? 'unsure' : step.answered ? 'answered' : ''}>
        <b>${i + 1}</b> ${step.unsure ? 'Unsure' : step.answered ? 'Answered' : 'Blank'}
      </button>`)}
    </div>
  </section>` : nothing, byId('exam-jumps'))
}
let job: AbortController | undefined
let mode: 'url' | 'text' = 'url'

const library = new Library(session => {
  resetRequest()
  resetResult()
  show({ title: session.title, draft: session.quiz, blocks: session.blocks,
    via: session.links ? 'Study session' : 'My quizzes' }, undefined, session)
})

function lessonOffer() {
  const slot = document.createElement('div')
  byId('lesson-saving').replaceChildren(slot)
  library.offer(slot, () => {
    const auto = byId('practice').querySelector('modern-quiz-auto')
    const reader = (auto?.shadowRoot || byId('practice')).querySelector<HTMLElement>('modern-quiz')
    if (!reader?.dataset.quiz) return
    const quiz = parseQuiz(reader.dataset.quiz)
    const blocks: Block[] = []
    let section = 'Overview'
    for (const node of byId('article-text').querySelectorAll('p, h3')) {
      const content = normalize(node.textContent || '')
      if (node.localName === 'h3') section = content
      else blocks.push({ text: content, section })
    }
    return { quiz, blocks, title: byId('lesson').textContent! + (auto ? '' : ' · Reviewed') }
  })
}
lessonOffer()
byId('practice').addEventListener('modernblog-selection', lessonOffer)
new MutationObserver(lessonOffer).observe(byId('practice'), { childList: true })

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
  byId('import-saving').replaceChildren()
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

function show(article: Reading, url?: URL, session?: StudySession) {
  const saveProgress = !!session || remember.checked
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
    byId('import-saving').replaceChildren()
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
    foldReading(false)
    examNavigator([])
    passages.replaceChildren(reading)
    passages.scrollTop = 0
    byId('quiz-side').scrollTop = 0
    credits.textContent = [article.via, url?.hostname].filter(Boolean).join(' · ')
    try {
      const quiz = saved ?? generateSelection(article.blocks, scope)
      const count = quiz.questions.length
      const label = count + (count === 1 ? ' question' : ' questions')
      sources.quiz = quiz
      credits.textContent += ' · ' + label
      const widget = document.createElement('modern-quiz') as ModernQuiz
      widget.setAttribute('theme', 'light')
      if (!saveProgress) widget.setAttribute('ephemeral', '')
      widget.dataset.source = '#web-passages'
      widget.passageNodes = Array.from(passages.querySelectorAll('p'))
      widget.onExamUpdate = items => { if (widget.isConnected) examNavigator(items) }
      widget.onStudyStage = stage => {
        if (!widget.isConnected) return
        foldReading(stage === 'exam' || stage === 'recall' || (stage === 'practice' && !!widget.linkedCards))
      }
      // Imports cannot choose a publisher's storage key. Reopening the same
      // draft restores its score without storing any of the imported text.
      const localQuiz = saved && session ? saved : { ...quiz, id: importId(quiz) }
      widget.linkedCards = saved && session ? session.links : undefined
      widget.startRound = saved && session ? session.round : undefined
      if (!widget.linkedCards) widget.topics = topicsFor(quiz, blocks)
      widget.dataset.quiz = JSON.stringify(localQuiz)
      byId('web-quiz').replaceChildren(widget)
      byId('draft-actions').hidden = !!widget.linkedCards
      if (!widget.linkedCards) {
        draftActions(quiz, blocks)
        if (saveProgress && !(saved && session)) {
          const slot = document.createElement('div')
          byId('import-saving').append(slot)
          library.offer(slot, () => ({ title: article.title, quiz: localQuiz, blocks }))
        }
      }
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
  byId('web-sources').replaceChildren(...(session?.links ? [] : [sources]))
  renderQuiz(article.draft ? { passages: 'page' } : {}, article.draft)
  sample.hidden = true
  imported.hidden = false
  endSplit = splitReader(byId('quiz-side'), byId('reading-side'))
  credits.tabIndex = -1
  credits.focus({ preventScroll: true })
  imported.scrollIntoView({ block: 'start' })
  if (session) byId('quiz-side').focus({ preventScroll: true })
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
      article = await fileReading(file, signal, message => { if (!signal.aborted) status(message) })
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
