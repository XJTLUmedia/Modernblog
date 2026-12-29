import { css, html, LitElement, nothing } from 'lit'
import { live } from 'lit/directives/live.js'
import { passageKeys, questionCount, selectedBlocks, supplementary, type Block, type Scope } from './source'
import type { Quiz } from './model'

type Group = { title: string; start: number; items: Block[] }

function groups(blocks: Block[]) {
  const result: Group[] = []
  for (const [i, block] of blocks.entries()) {
    let group = result.at(-1)
    if (!group || group.items[0].section !== block.section ||
        supplementary(group.items[0]) !== supplementary(block) || (!block.section && group.items.length === 10)) {
      group = { title: block.section || '', start: i, items: [] }
      result.push(group)
    }
    group.items.push(block)
  }
  return result
}

const plural = (n: number, noun: string) => n + ' ' + noun + (n === 1 ? '' : 's')

// Shared by the extension, embedded widget, importer and editor. Pending edits
// do not interrupt practice, and no passage content enters browser storage.
export class SourcePicker extends LitElement {
  static properties = {
    blocks: { attribute: false },
    scope: { attribute: false },
    quiz: { attribute: false },
    snapshot: { type: Boolean },
  }
  declare blocks: Block[]
  declare scope: Scope
  declare quiz?: Quiz
  declare snapshot?: boolean
  applyScope?: (scope: Scope) => boolean
  private editing = false
  private keys = new Map<Block, string>()
  private chosen = new Set<string>()
  private expanded = new Set<number>()
  private search = ''
  private count?: number
  private detailsOnly = false
  private mode: 'article' | 'page' | 'custom' = 'article'

  protected willUpdate(changed: Map<PropertyKey, unknown>) {
    if (!changed.has('blocks')) return
    this.keys = passageKeys(this.blocks || [])
    if (this.editing && this.mode !== 'custom') {
      const items = this.mode === 'page' ? this.blocks : selectedBlocks(this.blocks, {})
      this.chosen = new Set(items.map(b => this.keys.get(b)!))
    }
  }

  private includes = (b: Block) => this.chosen.has(this.keys.get(b)!)

  private toggle() {
    this.editing = !this.editing
    this.chosen = new Set(selectedBlocks(this.blocks, this.scope).map(b => this.keys.get(b)!))
    this.count = this.scope.count
    this.detailsOnly = !!this.scope.detailsOnly
    this.search = ''
    this.mode = this.scope.passages === 'page' ? 'page' : this.scope.passages ? 'custom' : 'article'
    this.expanded = new Set(groups(this.blocks).length === 1 ? [0] : [])
    this.requestUpdate()
  }

  private choose(items: Block[], include: boolean, replace = false, mode: SourcePicker['mode'] = 'custom') {
    if (replace) this.chosen.clear()
    for (const block of items) {
      const key = this.keys.get(block)!
      if (include) this.chosen.add(key)
      else this.chosen.delete(key)
    }
    this.mode = mode
    this.requestUpdate()
  }

  private apply() {
    const passages = this.mode === 'page' ? 'page' : this.mode === 'custom' ? new Set(this.chosen) : undefined
    if (!this.applyScope?.({ count: this.count, passages, detailsOnly: this.detailsOnly })) return
    this.editing = false
    this.requestUpdate()
    void this.updateComplete.then(() => this.renderRoot.querySelector<HTMLButtonElement>('.toggle')?.focus())
  }

  private group({ title, start, items }: Group, citations: Map<Block, number[]>) {
    const query = this.search.trim().toLowerCase()
    const match = (b: Block) => !query || title.toLowerCase().includes(query) || b.text.toLowerCase().includes(query)
    const shown = items.filter(match)
    if (!shown.length) return nothing
    const label = title || (items.length === 1 ? 'Passage ' + (start + 1) :
      'Passages ' + (start + 1) + '–' + (start + items.length))
    const n = shown.filter(this.includes).length
    const open = !!query || this.expanded.has(start)
    return html`
      <div class="group">
        <div class="row">
          <input type="checkbox" aria-label=${(query ? 'Include matches in ' : 'Include section ') + label} .checked=${live(n === shown.length)}
            .indeterminate=${live(n > 0 && n < shown.length)}
            @change=${(e: Event) => this.choose(shown, (e.target as HTMLInputElement).checked)}>
          <button class="section" type="button" aria-expanded=${String(open)}
            @click=${() => {
              if (query) this.search = ''
              if (open) this.expanded.delete(start)
              else this.expanded.add(start)
              this.requestUpdate()
            }}>
            <span aria-hidden="true">${open ? '▾' : '▸'}</span>
            <span>${label} <small>${n}/${shown.length}${query ? ' matches' : ''}${supplementary(items[0]) ? ' · Other page text' : ''}</small></span>
          </button>
          <button type="button" aria-label=${(query ? 'Only matches in ' : 'Only ') + label}
            @click=${() => this.choose(shown, true, true)}>Only</button>
        </div>
        ${open ? items.map((block, i) => match(block) ? html`
          <label class="passage">
            <input type="checkbox" .checked=${live(this.includes(block))}
              @change=${(e: Event) => this.choose([block], (e.target as HTMLInputElement).checked)}>
            <span><b>${start + i + 1}.</b> ${block.reviewOnly ? 'Needs review · ' : ''}${citations.has(block)
              ? html`<strong class="cited">Q${citations.get(block)!.join(', Q')}</strong> ` : nothing}${block.text}</span>
          </label>` : nothing) : nothing}
      </div>`
  }

  protected render() {
    if (!this.blocks?.length || !this.scope) return nothing
    const selected = selectedBlocks(this.blocks, this.scope)
    const extras = selectedBlocks(this.blocks, {}).length < this.blocks.length
    const name = this.scope.passages === 'page' ? this.snapshot ? 'Saved text' : 'Whole page' :
      this.scope.passages ? 'Selected text' : 'Whole article'
    const next = this.editing ? this.blocks.filter(this.includes) : []
    const citations = new Map<Block, number[]>()
    this.quiz?.questions.forEach((q, i) => {
      const b = selected.find(b => b.text.includes(q.quote))
      if (b) citations.set(b, [...(citations.get(b) || []), i + 1])
    })
    const uncited = selected.filter(b => !citations.has(b))
    const used = citations.size
    const list = this.editing ? groups(this.blocks).map(group => this.group(group, citations)).filter(x => x !== nothing) : []
    return html`
      <div class="box">
        <div class="row top">
          <div class="meta">
            <strong>${name}</strong> · ${plural(selected.length, 'passage')}
            ${this.scope.detailsOnly ? html`<small>Detailed questions only</small>` : nothing}
            ${this.quiz ? html`<small>${plural(this.quiz.questions.length, 'question')} · ${plural(used, 'passage')} cited</small>` : nothing}
          </div>
          <button type="button" class="toggle" aria-expanded=${String(this.editing)}
            @click=${this.toggle}>${this.editing ? 'Cancel' : 'Choose passages'}</button>
        </div>
        ${this.editing ? html`
          <div class="controls">
            <div class="row actions">
              ${extras ? html`<button type="button" @click=${() => this.choose(selectedBlocks(this.blocks, {}), true, true, 'article')}>Article only</button>` : nothing}
              <button type="button" @click=${() => this.choose(this.blocks, true, true, extras || this.snapshot ? 'page' : 'article')}>
                ${extras && !this.snapshot ? 'All page text' : 'Select all'}
              </button>
              ${uncited.length && used ? html`<button type="button"
                @click=${() => this.choose(uncited, true, true)}>Uncited only (${uncited.length})</button>` : nothing}
              <button type="button" @click=${() => this.choose([], false, true)}>Clear</button>
            </div>
            ${this.blocks.length > 6 ? html`
              <input type="search" placeholder="Find a section or passage" aria-label="Find a section or passage"
                .value=${live(this.search)} @input=${(e: Event) => { this.search = (e.target as HTMLInputElement).value; this.requestUpdate() }}>` : nothing}
            <div class="list" role="group" aria-label="Source passages">
              ${list.length ? list : html`<span role="status">No matching passages.</span>`}
            </div>
            <label class="row detail">
              <input type="checkbox" .checked=${live(this.detailsOnly)}
                @change=${(e: Event) => { this.detailsOnly = (e.target as HTMLInputElement).checked }}>
              <span>Detailed questions only<small>Exclude fill-in-the-blanks, even on retries.</small></span>
            </label>
            <div class="row bottom">
              <label>Questions
                <select @change=${(e: Event) => { this.count = Number((e.target as HTMLSelectElement).value) || undefined }}>
                  <option value="" .selected=${!this.count}>Auto (${questionCount(next)})</option>
                  ${Array.from({ length: 25 }, (_, i) => html`<option .selected=${this.count === i + 1}>${i + 1}</option>`)}
                </select>
              </label>
              <button type="button" class="primary" ?disabled=${!next.length} @click=${this.apply}>Generate quiz</button>
            </div>
            <small role="status">${next.length
              ? next.length + ' of ' + this.blocks.length + ' passages selected. Short selections may yield fewer questions.'
              : 'Choose at least one passage.'}</small>
          </div>` : nothing}
      </div>`
  }

  static styles = css`
    :host { display: block; text-align: start; color: inherit; font: 400 13px/1.5 system-ui,sans-serif; }
    * { box-sizing: border-box; }
    .box { margin: 0 0 14px; border-radius: 14px; border: 1px solid #8675aa60; background: #9480d009; }
    .row { display: flex; gap: 8px; align-items: center; }
    .top, .bottom { flex-wrap: wrap; justify-content: space-between; }
    .top { padding: 10px 13px; }
    .controls { padding: 0 13px 13px; }
    .meta { font-size: 13px; }
    small { opacity: .85; font-size: 12px; }
    .meta small { display: block; }
    .actions { flex-wrap: wrap; margin: 0 0 8px; gap: 4px; }
    button, input, select { font: inherit; color: inherit; border: 0; border-radius: 8px; background: transparent; }
    button, select { cursor: pointer; font-weight: 600; padding: 6px 9px; }
    button:hover, .passage:hover, button.toggle { background: #8870e820; }
    button.toggle:hover { background: #8870e838; }
    .primary { color: white; background: #5631ba; padding: 9px 13px; }
    .primary:hover { background: #412298; }
    .primary:disabled { opacity: .5; cursor: default; }
    :focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }
    .primary:focus-visible { outline-color: #9776ec; }
    input[type=search], select { border: 1px solid #8876aa88; padding: 7px 9px; }
    input[type=search] { width: 100%; margin-bottom: 8px; }
    input::placeholder { color: inherit; opacity: .7; }
    option { color: CanvasText; background: Canvas; }
    input[type=checkbox] { accent-color: #5734c7; cursor: pointer; width: 17px; height: 17px; flex: none; margin: 0; }
    .list { overflow: auto; max-height: min(43vh, 390px); overscroll-behavior: contain; overflow-wrap: anywhere; }
    .group { padding: 4px; border-top: 1px solid #8675aa44; }
    .section { display: flex; align-items: baseline; text-align: start; flex: 1; gap: 6px; padding-inline: 4px; min-width: 0; }
    .section small { font-weight: 400; }
    .cited { background: #8870e828; border-radius: 4px; font-size: 12px; padding: 1px 4px; }
    .passage { display: flex; gap: 8px; padding: 9px 6px 9px 14px; cursor: pointer; align-items: flex-start; }
    .passage input { margin-top: 2px; }
    .detail { cursor: pointer; padding: 10px 4px 3px; font-weight: 600; }
    .detail small { display: block; font-weight: 400; }
    .bottom { margin: 9px 0; }
    .bottom label { display: flex; gap: 7px; align-items: center; }
  `
}
if (!customElements.get('modernblog-sources')) customElements.define('modernblog-sources', SourcePicker)
