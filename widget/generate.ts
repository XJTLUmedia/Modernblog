import { label } from './identity'
import { extractKeywords } from 'yake-ts'
import { STOPWORDS } from 'yake-ts/stopwords/en'
import { normalize, parseQuiz, type Question, type Quiz } from './model'

export type Block = { text: string; hints?: string[] }
type Candidate = {
  term: string
  type: 'marked' | 'name' | 'phrase' | 'word'
  score: number
}
type Span = { sentence: string; block: number; context: string }
type Pick = Span & Candidate & { prompt: string; direct: boolean }

const lower = (s: string) => normalize(s).toLowerCase()
const bare = (s: string) => s.replace(/[.!?。！？]+$/u, '').trim()
const letter = /[\p{Letter}\p{Number}_]/u
const generic = new Set(
  (
    'article chapter example examples author tutorial guide section figure table page text post content question reading information result introduction note notes part ' +
    'click learn read previous next first second third following using used make makes show shows called important possible simple quickly different great good easy new large small similar basic ' +
    'really many people thing things point way help start get set end work works include includes want wants need needs provide provides support supports allow allows create creates common ' +
    'usually typically often ago avoid ensure check understand found add see keep skip tell tells build let lets try very general same today case year years time day days later current ' +
    'local remove insert return extend append print copy delete image type file home someone away item items miles kilometers feet meters special problem returned instead serve serves served' +
    ' ordinary whole complete best got gives long specific different demo material instructions example following below above ' +
    'idea ideas reason reasons thing things point points benefit benefits something everything someone option options situation piece pieces process processes paragraph paragraphs part parts author authors overview resource resources path step steps hint hints action actions detail details conclusion event events tool tools'
  ).split(' '),
)
const boilerplate =
  /(?:https?:\/\/|www\.|[\w.+-]+@[\w-]+\.|sign (?:in|up)|subscribe|accept (?:all )?cookies|cookie policy|terms of (?:use|service)|privacy policy|copyright|all rights reserved|newsletter|related (?:articles|posts)|leave a comment|share (?:this|on)|advertisement|click here|skip to content|table of contents|sponsored by|paid promotion|free trial|book a demo|limited.time offer|^(?:for more (?:details|information)|refer to|upgrade your|download our|follow us|join our|try our|discover our|give us feedback|buy now|learn more|see also|read more)\b)/iu

export function checkSources(quiz: Quiz, paragraphs: string[]) {
  for (const [index, question] of quiz.questions.entries()) {
    const quote = normalize(question.quote)
    if (paragraphs.filter((p) => p.includes(quote)).length !== 1)
      throw new Error('Question ' + (index + 1) + ' needs an exact quote from one unique article paragraph.')
  }
  return quiz
}

function sentences(text: string, segmenter?: Intl.Segmenter) {
  const parts = segmenter
    ? Array.from(segmenter.segment(text), (x) => x.segment.trim())
    : text.split(/(?<=[.!?。！？])\s+/u)
  // Segmenter can split a footnote after its opening bracket. Trim only the edges
  // so the remaining sentence still occurs verbatim in its source paragraph.
  return parts.flatMap(s => s.split(/\s+•(?:\s+|$)/u)).map((s) => s.replace(/^(?:(?:\[\d+\]|\d+\])\s*)+/u, '')
    .replace(/\s*(?:\[\d+\]|\[)+$/u, '').trim())
}

function usable(s: string) {
  return !boilerplate.test(s) &&
    !/^(?:last (?:modified|updated|reviewed)\b|this work (?:is|may be) in the public domain\b|text is available under the creative commons\b)/i.test(s) &&
    !/[\[【]\s*\d+(?:[-–, ]\d+)*\s*[\]】]|(?:^|\s)[…]|\.{3}|[?？:;,，、]$/u.test(s) &&
    !/^(?:\d+\]|[)\]}]|(?:in|as shown in|for) (?:this|the (?:preceding|previous|following)) (?:example|snippet|demo|code|diagram)\b)/iu.test(s) &&
    (s.match(/[\[({]/g)?.length ?? 0) === (s.match(/[\])}]/g)?.length ?? 0)
}

// Bound work on a page with many comments or a very long chapter. Sample across the article.
function sample<T>(items: T[], max: number) {
  if (items.length <= max) return items
  return Array.from({ length: max }, (_, i) => items[Math.round((i * (items.length - 1)) / (max - 1))])
}

function spans(blocks: Block[]) {
  const segmenter =
    typeof Intl.Segmenter === 'function'
      ? new Intl.Segmenter(undefined, { granularity: 'sentence' })
      : undefined
  const lines: Span[] = []
  for (const block of sample(
    blocks.map((_, i) => i),
    100,
  )) {
    const text = blocks[block].text
    if (text.length < 30 || text.length > 6000) continue
    const parts = sentences(text, segmenter)
    for (const [i, sentence] of parts.entries()) {
      if (
        sentence.length < 30 ||
        sentence.length > 295 ||
        !usable(sentence) ||
        sentence.includes('____') ||
        !/(?:[\p{L}]{2,}\s+){1}|[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]{5}/u.test(sentence) ||
        (sentence.match(/\p{L}/gu)?.length || 0) < sentence.length * 0.52
      )
        continue
      const context =
        [parts[i + 1], parts[i - 1]].find(
          (s) => s && s.length >= 24 && s.length <= 220 && usable(s),
        ) || ''
      lines.push({ sentence, block, context })
    }
  }
  return sample(lines, 120)
}

function termsFor(blocks: Block[], lines: Span[]) {
  const dict = new Map<string, Candidate>()
  const put = (value: string, type: Candidate['type'], score: number) => {
    const term = normalize(value),
      key = lower(term)
    if (
      term.length < 2 ||
      term.length > 54 ||
      !/\p{L}/u.test(term) ||
      /^[\x22'“”‘’]|[\x22'“”‘’]$/u.test(term) ||
      /[<>{}|\n\r@]|^(?:[^\p{L}\p{N}_]+$|[-.,;:])|[-,;:]$/u.test(term) ||
      term.split(' ').some(word => /^(?:in|of|for|with|is|are|was|or|and|the|they|them|those|our|your|you|us|has|have|that|these|its|their|can|will|also|what|why|how)$/i.test(word)) ||
      boilerplate.test(term) ||
      term.split(' ').length > 4 ||
      /^(?:write|read|work|deploy|plan|create|review|explore|save|open|edit|delete|add|run|this|your|our|try|see|use|check|build|set|choose|step|returned|special|next) /i.test(
        term,
      ) ||
      generic.has(key) ||
      /[:!?]$/.test(term) ||
      STOPWORDS.has(key) ||
      (/^[a-z]{2,3}$/i.test(term) && term !== term.toUpperCase() && type !== 'marked')
    )
      return
    if ((dict.get(key)?.score ?? 0) < score) dict.set(key, { term, type, score })
  }
  for (const block of new Set(lines.map((s) => s.block))) {
    for (const hint of (blocks[block].hints || []).slice(0, 20)) put(hint, 'marked', 90)
  }
  for (const { sentence } of lines) {
    const definition = sentence.match(
      /^(?:[Tt]he |[Aa]n? )?([\p{L}\d][\p{L}\d.'-]*(?: [\p{L}\d][\p{L}\d.'-]*){0,2}) (?:is|are|means|refers to|denotes|stands for)\s+/u,
    )
    if (
      definition &&
      definition[1].length >= 3 &&
      !definition[1].split(' ').some((part) => STOPWORDS.has(lower(part)) || generic.has(lower(part)))
    )
      put(definition[1], 'phrase', 59)
  }
  const text = lines.map((x) => x.sentence).join('\n')
  for (const name of text.matchAll(
    /\b(?:[A-Z]{2,}[a-z0-9]*|[A-Za-z][\w]*[-.][A-Za-z][\w.-]*[\w]|[a-zA-Z]+[A-Z][a-z]+[\w]*)(?!\w)/g,
  ))
    put(name[0], 'name', 67)
  // YAKE ranks expressions from this document and needs neither model downloads nor external services.
  const keys = extractKeywords(text, { limit: 100, maxNgramSize: 2, dedupeThreshold: 1 })
  for (const [rank, key] of keys.entries()) {
    if (
      key.keyword.length < 4 ||
      /^(?:\S+ (?:makes|helps|walks|talks|aids|needs|finds|looks|uses|this|process|really|gets|goes|includes|shows|called|like|gives|offers|provides|allows|means|describes|belongs|contains))$/i.test(
        key.keyword,
      ) ||
      key.keyword.split(' ').some((word) => generic.has(lower(word))) ||
      /(?:\b(?:is|are|has|was|be|have|with|for|will|can|and|to|of|the|not)\b)/i.test(key.keyword)
    )
      continue
    put(
      key.keyword,
      key.ngramSize > 1 ? 'phrase' : 'word',
      25 + Math.min(16, key.occurrences * 4) + 13 / (1 + rank * 0.08),
    )
  }
  // Segment unspaced languages where a whitespace-based keyword extractor can return entire clauses.
  if (
    typeof Intl.Segmenter === 'function' &&
    /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(text)
  ) {
    const words = new Intl.Segmenter(undefined, { granularity: 'word' })
    const counts = new Map<string, number>()
    for (const { segment, isWordLike } of words.segment(text)) {
      if (isWordLike && /^[\p{Script=Han}\p{Script=Katakana}]{2,10}$/u.test(segment))
        counts.set(segment, (counts.get(segment) ?? 0) + 1)
    }
    for (const [term, n] of counts) put(term, 'word', 20 + Math.min(n, 6) * 5)
  }
  return Array.from(dict.values())
    .sort((a, b) => b.score - a.score)
    .slice(0, 180)
}

function questionFor(line: Span, c: Candidate): Pick | null {
  const { sentence } = line
  const text = sentence.toLowerCase(),
    key = lower(c.term),
    index = text.indexOf(key)
  if (index < 0 || index !== text.lastIndexOf(key) || key.length > sentence.length * 0.45) return null
  const left = sentence.slice(0, index),
    right = sentence.slice(index + key.length)
  const term = sentence.slice(index, index + key.length)
  if (lower(term) !== key || term.length !== key.length) return null
  // A keyword model may suggest an ordinary word inside a technical identifier,
  // or a fragment of a prompt that only makes sense beside a missing code block.
  if (/[.]\p{L}/u.test(right.slice(0, 2)) || /^\(/.test(right) && !term.endsWith(')')) return null
  if (/\b(?:in this (?:example|case|snippet)|as (?:shown|seen) (?:above|below)|the (?:above|following) (?:code|command|example)|warning us that|walk you through)\b/i.test(sentence)) return null
  if (/^(?:it|they|this|these|those|that|we|you|he|she)\b/i.test(term)) return null
  if (/^[a-zA-Z_][\w.]*\([^)]*\)\s+[A-Z]/.test(sentence)) return null
  if (
    !/[\p{Script=Han}\p{Script=Katakana}]/u.test(term) &&
    (letter.test(left.slice(-1)) ||
      letter.test(right.slice(0, 1)) ||
      /[-=/.]$/.test(left) ||
      /^[-=]/.test(right))
  )
    return null
  // Ask a direct definition question only for a literal subject and predicate.
  const definition =
    /^(?:the |an? )?$/i.test(left) &&
    right.match(/^\s+(?:is|are|means|refers to|denotes|stands for)\s+(.+)$/i)
  const description = definition && bare(definition[1])
  // A code operator such as Python’s “is” can be mistaken for a definition.
  if (description && /^(?:and|or|but|is|are)\b/i.test(description)) return null
  const direct =
    !!description &&
    description.length > 16 &&
    !/^(?:not|also|often|usually|sometimes|typically|used|one of|always|very|just|only|still|that|our|your|the same|a way to|itself|and|or|but|the following|[a-z]+ing (?:us|you|it))\b/i.test(
      description,
    )
  if (
    direct &&
    /\b(?:this|that|each|same|it|another|the entire) (?:process|approach|method|case|thing|one|task|result|project)\b/i.test(
      description as string,
    )
  )
    return null
  // Keep the wording of article relationships. Never infer a cause from a shared sentence.
  const named = left.match(
    /^(The [\p{L}-]+(?: [\p{L}-]+)?) (can|must|may|should) ([a-z]+) an? ([\p{L}-]+) (?:called|named) (?:an? )?$/iu,
  )
  const withClause = /^with $/i.test(left) && right.match(/^,\s+(.+)$/)
  const relation =
    named && right.trim().length > 8 && !/[,;:]/.test(right)
      ? 'Which ' +
        named[4] +
        ' ' +
        named[2] +
        ' ' +
        named[1].replace(/^The /, 'the ') +
        ' ' +
        named[3] +
        ' ' +
        bare(right) +
        '?'
      : withClause && withClause[1].length > 28 && /^(?:a |an |the )/i.test(withClause[1])
        ? 'Which term goes with this behavior? “' + withClause[1] + '”'
        : ''
  const prompt =
    relation ||
    (direct && /^means\b/i.test(right.trim())
      ? 'Which term means “' + String(description).replace(/^that /i, '') + '”?'
      : direct
        ? 'Which term does the article describe as “' + description + '”?'
        : 'Which term completes the passage? “' + left + '____' + right + '”')
  const score =
    c.score +
    (direct ? 53 : 0) +
    (relation ? 24 : 0) +
    (line.context ? 4 : 0) +
    (sentence.length >= 55 && sentence.length < 175 ? 10 : 0) +
    (direct && /^(?:an? |the |a type of )/i.test(String(description)) ? 9 : 0) -
    (sentence.includes(';') || sentence.length > 210 ? 13 : 0) -
    (/^(?:it|they|if it|this|that|by contrast|as a result|for example|in addition)\b/i.test(sentence)
      ? 14
      : 0) -
    (/\b(?:it|this|that|these|which)\b/i.test(right) && right.length < 38 ? 8 : 0) -
    (/(?:ing|ly|ed)$/i.test(term) && c.type === 'word' ? 13 : 0)
  return { ...line, ...c, term, score, prompt, direct: direct || !!relation }
}

function alternatives(candidate: Pick, terms: Candidate[], definitions: Set<string>) {
  const key = lower(candidate.term),
    source = lower(candidate.sentence)
  const distance = (other: Candidate) => {
    const paired = (t: Candidate) => t.type === 'marked' || t.type === 'name'
    const isCapital = (v: string) => /^[A-Z]/.test(v)
    return (
      (candidate.direct && definitions.has(lower(other.term)) ? 49 : 0) +
      (/\(|\)/.test(candidate.term) === /\(|\)/.test(other.term) ? 24 : 0) +
      (/^[A-Z]{2,}$/.test(candidate.term) === /^[A-Z]{2,}$/.test(other.term) ? 16 : 0) +
      (isCapital(candidate.term) === isCapital(other.term) ? 16 : 0) +
      (candidate.type === other.type ? 35 : paired(candidate) === paired(other) ? 13 : 0) +
      (/^[a-z]+\s/i.test(candidate.term) === /^[a-z]+\s/i.test(other.term) ? 7 : 0) +
      (key.split(' ').length === other.term.split(' ').length ? 12 : 0) +
      (/\d/.test(other.term) === /\d/.test(key) ? 7 : 0) +
      (/-/.test(other.term) === /-/.test(key) ? 5 : 0) -
      Math.abs(other.term.length - key.length) * 0.7 +
      other.score * 0.1
    )
  }
  const choices: string[] = []
  for (const other of terms
    .filter((t) => {
      const term = lower(t.term)
      return (
        !source.includes(term) &&
        !term.includes(key) &&
        !key.includes(term) &&
        (!/(?:ly|ed)$/i.test(t.term) || definitions.has(term)) &&
        !candidate.prompt.toLowerCase().includes(term)
      )
    })
    .sort((a, b) => distance(b) - distance(a))) {
    if (choices.some((t) => lower(t).includes(lower(other.term)) || lower(other.term).includes(lower(t))))
      continue
    choices.push(other.term)
    if (choices.length === 2) break
  }
  return choices
}

export function generateQuiz(
  blocks: Block[],
  options: { count?: number; id?: string; title?: string } = {},
): Quiz {
  const count = Number.isInteger(options.count) ? Math.min(5, Math.max(1, options.count!)) : 3
  const source = blocks.map((b) => ({ ...b, text: normalize(b.text) }))
  const paragraphs = source.map((p) => p.text)
  const lines = spans(source)
  const terms = termsFor(source, lines)
  const picks: Pick[] = []
  for (const line of lines) {
    if (paragraphs.filter((p) => p.includes(line.sentence)).length !== 1) continue
    for (const term of terms) {
      const option = questionFor(line, term)
      if (option) picks.push(option)
    }
  }
  const ranked = picks.sort((a, b) => b.score - a.score || a.block - b.block)
  const definitions = new Set(picks.filter((x) => x.direct).map((x) => lower(x.term)))
  const selected: { pick: Pick; choices: string[] }[] = []
  const used = new Set<string>()
  for (const repeatBlock of [false, true]) {
    for (const pick of ranked) {
      if (selected.length >= count) break
      if (
        used.has(lower(pick.term)) ||
        selected.some(
          ({ pick: p }) => p.sentence === pick.sentence || (!repeatBlock && p.block === pick.block),
        )
      )
        continue
      const choices = alternatives(pick, terms, definitions)
      if (!choices.length) continue
      // With no second distractor, allow only an explicit definition or a term marked by the writer.
      if (choices.length < 2 && !pick.direct && pick.type !== 'marked') continue
      used.add(lower(pick.term))
      selected.push({ pick, choices })
    }
  }
  if (!selected.length)
    throw new Error(
      'No reliable questions found. Choose an article with a few distinct sentences and concepts.',
    )
  const base = parseInt(label(selected[0].pick.sentence), 36) % 3
  const questions: Question[] = selected
    .sort((a, b) => a.pick.block - b.pick.block)
    .map(({ pick, choices }, i) => {
      const answer = (i + base) % (choices.length + 1)
      choices.splice(answer, 0, pick.term)
      return {
        id: 'q-' + label(pick.sentence),
        prompt: pick.prompt,
        choices,
        answer,
        explanation:
          pick.context && !selected.some((x) => x.pick.sentence === pick.context)
            ? pick.context
            : (pick.direct ? 'The passage uses the term “' : 'The missing wording is “') + pick.term + '”.',
        quote: pick.sentence,
      }
    })
  return checkSources(
    parseQuiz(
      JSON.stringify({
        version: 1,
        id: options.id || 'auto-' + label(paragraphs.join('\n')),
        title: options.title || 'Article practice',
        questions,
      }),
    ),
    paragraphs,
  )
}
