import { html, render, nothing } from 'lit'
import { keyed } from 'lit/directives/keyed.js'
import { live } from 'lit/directives/live.js'
import './source-picker'
import { checkSources, draftPrompt, markdownBlocks, plainBlocks } from './markdown'
import { generateQuiz, type Block } from './generate'
import { selectedBlocks, type Scope } from './source'
import { draftBlocks, draftLimit } from './save-draft'
import { embed, parseQuiz, type Exercise, type Question, type Quiz } from './model'

const root = document.querySelector<HTMLElement>('#editor')!
// crypto.randomUUID is unavailable on some HTTP intranets.
const freshId = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(12)), (n) => n.toString(16).padStart(2, '0')).join('')
const emptyExercise = (): Exercise => ({
  prompt: '',
  choices: ['', '', ''],
  answer: -1,
  explanation: '',
})
const fresh = (): Question => ({ id: 'q-' + freshId(), ...emptyExercise(), quote: '' })
let quiz: Quiz = { version: 1, title: 'Quick check', id: 'quiz-' + freshId(), questions: [fresh()] }
let article = ''
let paragraphs: string[] = []
let blocks: Block[] = []
let scope: Scope = {}
let sourceMode: 'article' | 'snapshot' = 'article'
const hasDraft = () =>
  quiz.questions.some((q) => q.prompt || q.quote || q.explanation || q.choices.some(Boolean) || q.followUp)
let articleError = ''
let prompt = ''
let pasted = ''
let selected = 0
let approved = false
let hosted = location.hostname === 'xjtlumedia.github.io'
let message = ''
let timeout: number
const value = (e: Event) => (e.currentTarget as HTMLInputElement).value
function notify(text: string) {
  message = text
  clearTimeout(timeout)
  timeout = window.setTimeout(() => {
    message = ''
    draw()
  }, 5000)
  draw()
}
function changed() {
  approved = false
  draw()
}
function select(index: number) {
  selected = index
  draw()
  root.querySelector<HTMLInputElement>('#prompt')?.focus()
}

function updateArticle(text: string, automatic = false, parsed?: Block[]) {
  scope = {}
  sourceMode = 'article'
  blocks = []
  article = text
  paragraphs = []
  articleError = ''
  prompt = ''
  try {
    blocks = parsed ?? markdownBlocks(article)
    paragraphs = blocks.map((b) => b.text)
    if (paragraphs.length) prompt = draftPrompt(selectedBlocks(blocks, scope))
  } catch (e) {
    articleError = (e as Error).message
  }
  if (automatic && !hasDraft() && paragraphs.length) {
    try {
      quiz = generateQuiz(selectedBlocks(blocks, scope), { id: quiz.id, verifyAgainst: blocks })
      selected = 0
    } catch {
      /* Leave manual editing available. */
    }
  }
  changed()
}

function generateLocal(next: Scope = scope) {
  if (hasDraft() && !confirm('Replace the questions in this editor with a new draft?')) return false
  try {
    const source = selectedBlocks(blocks, next)
    quiz = generateQuiz(source, { id: quiz.id, title: quiz.title, count: next.count, detailsOnly: next.detailsOnly, verifyAgainst: blocks })
    scope = next
    prompt = draftPrompt(source, scope.count)
    selected = 0
    changed()
    notify('Draft ready. Check the questions and follow-ups against their supporting passages.')
    return true
  } catch (error) {
    notify((error as Error).message)
    return false
  }
}

async function openFile(ev: Event) {
  const field = ev.currentTarget as HTMLInputElement
  const file = field.files?.[0]
  if (!file) return
  field.value = ''
  try {
    if (file.size > draftLimit) throw new Error('Choose a file up to 8 MiB.')
    const content = await file.text()
    if (file.name.toLowerCase().endsWith('.json')) {
      pasted = content
      loadDraft()
    } else {
      if (!/\.(?:markdown|md|txt)$/i.test(file.name) || content.includes('\0'))
        throw new Error('Choose a Markdown, text or quiz JSON file.')
      const parsed = /\.txt$/i.test(file.name) ? plainBlocks(content) : markdownBlocks(content)
      if (!parsed.length) throw new Error('No article paragraphs found. Your draft is unchanged.')
      if ((hasDraft() || article.trim()) && !confirm('Replace the current article and its questions?')) return
      quiz = { version: 1, title: 'Quick check', id: 'quiz-' + freshId(), questions: [fresh()] }
      selected = 0
      updateArticle(content, true, parsed)
      notify(
        hasDraft()
          ? 'Draft generated locally. Review it below.'
          : 'Article loaded. You can write a question below.',
      )
    }
  } catch (e) {
    notify((e as Error).message)
  }
}

function loadDraft() {
  try {
    const raw = JSON.parse(
      pasted
        .trim()
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/\s*```$/, ''),
    )
    const next = parseQuiz(JSON.stringify(raw?.draft ?? raw))
    if (
      (hasDraft() || (raw?.passages && article.trim())) &&
      !confirm('Replace this draft with the imported questions and any saved passages?')
    )
      return
    if (raw?.passages !== undefined) {
      const imported = draftBlocks(raw)
      const lines = imported.map(b => b.text)
      checkSources(next, lines)
      scope = { passages: 'page' }
      blocks = imported
      paragraphs = lines
      article = paragraphs.join('\n\n')
      sourceMode = 'snapshot'
      articleError = ''
      prompt = draftPrompt(blocks)
    }
    quiz = next
    selected = 0
    pasted = ''
    changed()
    notify('Draft loaded. Review the questions and sources below.')
  } catch (e) {
    notify((e as Error).message)
  }
}
async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    notify('Copied to clipboard.')
  } catch {
    notify('Clipboard unavailable. Select the text and copy it manually.')
  }
}
function save(text: string) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
  link.download = 'quiz.json'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 5000)
}

function editExercise(item: Exercise, followUp = false) {
  const prefix = followUp ? 'follow-' : ''
  const name = followUp ? 'Follow-up ' : ''
  return html`
    <label for=${prefix + 'prompt'}>${followUp ? 'Follow-up question' : 'Question ' + (selected + 1)}</label>
    <textarea id=${prefix + 'prompt'} rows="2" maxlength="500"
      .value=${live(item.prompt)}
      @input=${(e: Event) => { item.prompt = value(e); changed() }}></textarea>
    <div class="label">Choices <span>· select the correct answer</span></div>
    ${item.choices.map((choice, i) => html`<div class="options">
      <input type="radio" name=${prefix + 'answer'}
        aria-label=${name + 'Mark choice ' + (i + 1) + ' correct'}
        .checked=${live(item.answer === i)}
        @change=${() => { item.answer = i; changed() }} />
      <input maxlength="320" aria-label=${name + 'Choice ' + (i + 1)} placeholder=${'Choice ' + (i + 1)}
        .value=${live(choice)}
        @input=${(e: Event) => { item.choices[i] = value(e); changed() }} />
      ${item.choices.length > 2 ? html`<button aria-label=${name + 'Remove choice ' + (i + 1)}
        @click=${() => {
          item.choices.splice(i, 1)
          if (item.answer === i) item.answer = -1
          else if (item.answer > i) item.answer--
          changed()
        }}>×</button>` : nothing}
    </div>`)}
    ${item.choices.length < 6 ? html`<button @click=${() => {
      item.choices.push('')
      changed()
    }}>+ Choice</button>` : nothing}
    <label for=${prefix + 'why'}>Explain the ${followUp ? 'follow-up ' : ''}answer</label>
    <textarea id=${prefix + 'why'} rows="3" maxlength="900"
      .value=${live(item.explanation)}
      @input=${(e: Event) => { item.explanation = value(e); changed() }}></textarea>
  `
}

function draw() {
  const q = quiz.questions[selected]
  let checked: Quiz | undefined
  let error = ''
  try {
    if (!paragraphs.length)
      throw new Error(articleError || 'Start with a paragraph of at least 10 characters.')
    for (const [i, item] of quiz.questions.entries()) {
      if (
        !item.prompt.trim() ||
        !item.explanation.trim() ||
        item.choices.some((s) => !s.trim()) ||
        !item.quote.trim() ||
        item.answer < 0
      )
        throw new Error(
          'Complete question ' + (i + 1) + ', including a correct choice, explanation and quote.',
        )
      const follow = item.followUp
      if (follow && (!follow.prompt.trim() || !follow.explanation.trim() ||
        follow.choices.some(choice => !choice.trim()) || follow.answer < 0))
        throw new Error('Complete or remove the follow-up for question ' + (i + 1) + '.')
    }
    checked = checkSources(parseQuiz(JSON.stringify(quiz)), paragraphs)
  } catch (e) {
    error = (e as Error).message
  }
  const json = checked ? JSON.stringify(checked, null, 2) : ''
  const script = hosted ? 'https://xjtlumedia.github.io/Modernblog/modern-quiz.js' : './modern-quiz.js'
  const snippet = approved && checked ? embed(checked, script) : ''
  render(
    html`
      <div class="layout">
        <div>
          <section class="panel">
            <h2>1. Add your article</h2>
            <label for="load-file">Open a saved draft, Markdown or text file</label>
            <input id="load-file" type="file" accept=".json,.md,.markdown,.txt" @change=${openFile} />
            ${sourceMode === 'snapshot' ? html`<p class="notice">Showing the saved passages. Check the original article before approval. You can replace this text with the full article.</p>` : nothing}
            <label for="article">Markdown or plain text</label>
            <textarea
              id="article"
              rows="6"
              placeholder="Paste the article as it appears on your site…"
              .value=${live(article)}
              @input=${(e: Event) => updateArticle(value(e), (e as InputEvent).inputType === 'insertFromPaste')}
            ></textarea>
            <small
              >${articleError || paragraphs.length + ' source paragraphs · Markdown formatting is removed.'}</small
            >
            ${blocks.length ? html`<modernblog-sources
              .blocks=${blocks} .scope=${scope} .quiz=${checked} .applyScope=${generateLocal} .snapshot=${sourceMode === 'snapshot'}
            ></modernblog-sources>` : nothing}
            <div class="row">
              <button class="action" ?disabled=${!paragraphs.length} @click=${() => generateLocal()}>
                ${hasDraft() ? 'Regenerate locally' : 'Generate questions'}
              </button>
            </div>
            <small
              >A new article generates a first draft on paste or file import. No model or account
              needed.</small
            >
            <details>
              <summary>Draft with AI or import quiz JSON</summary>
              <p>
                Copy a prompt into your preferred AI tool, then paste its JSON reply below. Only share text
                you can disclose to that provider. You can also paste an exported quiz to revise it.
              </p>
              ${
                prompt
                  ? html`<label for="ai">Prompt with article text</label>
                      <textarea readonly id="ai" class="mono" rows="3" .value=${prompt}></textarea>
                      <div class="row"><button @click=${() => copy(prompt)}>Copy prompt</button></div>`
                  : html`<p class="notice">Add the article to create a prompt.</p>`
              }
              <label for="json">Quiz JSON</label>
              <textarea
                id="json"
                class="mono"
                rows="4"
                .value=${live(pasted)}
                @input=${(e: Event) => {
                  pasted = value(e)
                }}
              ></textarea>
              <div class="row"><button @click=${loadDraft}>Import for review</button></div>
            </details>
          </section>
          <section class="panel">
            <h2>2. Edit questions</h2>
            <label for="title">Quiz title</label>
            <input
              id="title"
              maxlength="120"
              .value=${live(quiz.title)}
              @input=${(e: Event) => {
                quiz.title = value(e)
                changed()
              }}
            />
            <div class="row">
              ${quiz.questions.map(
                (_, i) =>
                  html`<button
                    class=${i === selected ? 'action' : ''}
                    aria-label=${'Question ' + (i + 1)}
                    aria-pressed=${i === selected}
                    @click=${() => select(i)}
                  >
                    ${i + 1}
                  </button>`,
              )}
              ${
                quiz.questions.length < 25
                  ? html`<button
                      @click=${() => {
                        quiz.questions.push(fresh())
                        approved = false
                        select(quiz.questions.length - 1)
                      }}
                    >
                      + Question
                    </button>`
                  : nothing
              }
            </div>
            ${keyed(
              q.id,
              html`
                <label for="passage">Source paragraph</label>
                <select
                  id="passage"
                  @change=${(e: Event) => {
                    if (value(e) !== '') q.quote = paragraphs[Number(value(e))].slice(0, 800)
                    ;(e.currentTarget as HTMLSelectElement).selectedIndex = 0
                    changed()
                  }}
                >
                  <option value="">Choose a paragraph to quote…</option>
                  ${paragraphs.map((p, i) => html`<option value=${i}>${i + 1}. ${p.slice(0, 120)}</option>`)}
                </select>
                <label for="quote">Supporting quote <span>· use the exact wording</span></label>
                <textarea
                  id="quote"
                  rows="3"
                  maxlength="800"
                  .value=${live(q.quote)}
                  @input=${(e: Event) => {
                    q.quote = value(e)
                    changed()
                  }}
                ></textarea>
                ${editExercise(q)}
                <div class="followup">
                  ${q.followUp ? html`
                    <h3>Follow-up quiz</h3>
                    <small>Ask about the same quote from another angle. This appears after a missed answer.</small>
                    ${editExercise(q.followUp, true)}
                    <div class="row"><button @click=${() => {
                      if (!confirm('Remove this follow-up question?')) return
                      delete q.followUp
                      changed()
                    }}>Remove follow-up</button></div>
                  ` : html`
                    <div class="row"><button @click=${() => {
                      q.followUp = emptyExercise()
                      changed()
                      root.querySelector<HTMLTextAreaElement>('#follow-prompt')?.focus()
                    }}>+ Follow-up question</button></div>
                    <small>Without a second prompt, readers retry this question with choices hidden at first.</small>
                  `}
                </div>
                ${
                  quiz.questions.length > 1
                    ? html`<div class="row">
                        <button
                          @click=${() => {
                            if (!confirm('Remove this question from the draft?')) return
                            quiz.questions.splice(selected, 1)
                            approved = false
                            select(Math.max(0, selected - 1))
                          }}
                        >
                          Remove this question
                        </button>
                      </div>`
                    : nothing
                }
              `,
            )}
          </section>
          <section class="panel">
            <h2>3. Review and export</h2>
            <label for="slug">Quiz ID <span>· unique on your site, keep it stable for review</span></label>
            <input
              id="slug"
              maxlength="80"
              .value=${live(quiz.id)}
              @input=${(e: Event) => {
                quiz.id = value(e)
                changed()
              }}
            />
            <small>Letters, numbers, underscores and hyphens. Start with a letter or number.</small>
            ${
              error
                ? html`<p class="notice">${error}</p>`
                : html` <label class="approve"
                    ><input
                      type="checkbox"
                      .checked=${live(approved)}
                      @change=${(e: Event) => {
                        approved = (e.currentTarget as HTMLInputElement).checked
                        draw()
                      }}
                    />
                    I checked every question, follow-up, answer and quote against the article.</label
                  >`
            }
            ${
              snippet
                ? html` <label for="hosting">Script location</label>
                    <select
                      id="hosting"
                      @change=${(e: Event) => {
                        hosted = value(e) === 'hosted'
                        draw()
                      }}
                    >
                      <option value="hosted" ?selected=${hosted}>ModernBlog on GitHub Pages</option>
                      <option value="local" ?selected=${!hosted}>Self-host alongside this page</option>
                    </select>
                    <small
                      >${hosted ? 'The browser loads the script from GitHub Pages.' : html`<a href="modern-quiz.js" download>Download the script</a> and place it beside your article.`}</small
                    >
                    <label for="embed">HTML to place after the article</label>
                    <textarea readonly class="mono" id="embed" rows="5" .value=${snippet}></textarea>
                    <div class="row">
                      <button class="action" @click=${() => copy(snippet)}>Copy HTML</button>
                      <button @click=${() => save(json)}>Download JSON</button>
                      <button @click=${() => copy(json)}>Copy JSON</button>
                    </div>
                    <small
                      >Includes public answer keys and quotes. For learning only. Keep the script once per
                      page.</small
                    >`
                : nothing
            }
          </section>
        </div>
        <section class="preview">
          <h2>Reader preview</h2>
          ${
            checked
              ? html`<modern-quiz ephemeral theme="light" data-quiz=${json}></modern-quiz>`
              : html`<div class="notice">${error}</div>`
          }
          ${
            paragraphs.length
              ? html`<details open>
                  <summary>Source text</summary>
                  ${paragraphs.map((p) => html`<p>${p}</p>`)}
                </details>`
              : nothing
          }
        </section>
      </div>
      <div role="status" id="status">${message}</div>
    `,
    root,
  )
}
async function openStudio() {
  const transfer = location.hash.match(/^#draft-([0-9a-f]{32})$/)
  if (transfer && /^https?:$/.test(location.protocol) && typeof BroadcastChannel === 'function') {
    history.replaceState(null, '', location.pathname + location.search)
    const channel = new BroadcastChannel('modernblog-draft-' + transfer[1])
    render(html`<p role="status">Opening your generated quiz…</p>`, root)
    const timer = setTimeout(() => {
      channel.close()
      notify('The original tab did not respond. Save the draft there and open its JSON file here.')
    }, 10000)
    channel.onmessage = event => {
      if (event.origin !== location.origin || typeof event.data !== 'string' || event.data.length > draftLimit) return
      channel.close()
      clearTimeout(timer)
      pasted = event.data
      loadDraft()
    }
    channel.postMessage('ready')
    return
  }
  const tutorial = new URLSearchParams(location.search).get('tutorial')
  if (tutorial === 'auto' || tutorial === 'cache') {
    render(html`<p role="status">Opening the caching tutorial…</p>`, root)
    try {
      const { article: source, quiz: reviewed } = JSON.parse(document.querySelector('#tutorial-data')!.textContent!)
      if (tutorial === 'auto') {
        updateArticle(source)
        quiz = generateQuiz(blocks, { id: 'modernblog-auto-cache', title: 'From this article' })
        changed()
      } else {
        quiz = parseQuiz(JSON.stringify(reviewed))
        updateArticle(source)
      }
      return
    } catch {
      notify('Could not load the tutorial. You can still add your own article.')
    }
  }
  draw()
}
void openStudio()
