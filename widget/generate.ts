import { label } from './identity'
import nlp from 'compromise/two'
import { extractKeywords } from 'yake-ts'
import { STOPWORDS } from 'yake-ts/stopwords/en'
import { normalize, parseQuiz, type Exercise, type Question, type Quiz } from './model'
import { clearPhrase, evidence, mentions, type Evidence } from './evidence'
import { analyze, exercise, keywords, pairedQuestions, ruleQuestion, similarity, type Detail, type Span } from './details'
import { questionCount, selectedBlocks, sourceBlocks, type Block, type Scope } from './source'

export type { Block } from './source'
type Candidate = {
  term: string
  type: 'marked' | 'name' | 'phrase' | 'word'
  score: number
  group?: string
}
type Pick = Span & Candidate & { prompt: string; direct: boolean; detail?: Detail; cue?: string }
type Alternative = Candidate & { region: string }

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
    'idea ideas reason reasons thing things point points benefit benefits something everything someone option options situation piece pieces process processes paragraph paragraphs part parts author authors overview resource resources path step steps hint hints action actions detail details conclusion event events tool tools ' +
    'answer answers goal goals purpose objective objectives takeaway takeaways challenge challenges difference differences approach approaches point main key important simply fact facts method solution issue issues'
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
  // Some locales split a person's initials or an abbreviation before a
  // proper noun. Do not let that turn the end of a name into the subject.
  const sentences: string[] = []
  for (const part of parts) {
    if (/(?:\b(?:[A-Z]\.)+|\b(?:Mrs?|Dr|Ms|Prof|St|Sr|Jr|Fig|No|vs)\.)$/.test(sentences.at(-1) || ''))
      sentences[sentences.length - 1] += ' ' + part
    else sentences.push(part)
  }
  return sentences.flatMap(s => s.split(/\s+•(?:\s+|$)/u)).map((s) => s.replace(/^(?:(?:\[\d+\]|\d+\])\s*)+/u, '')
    .replace(/\s*(?:\[\d+\]|\[)+$/u, '').trim())
}

function usable(s: string) {
  return !boilerplate.test(s) &&
    !/^(?:[A-Z\d .,:!?/-]+|[^\p{L}\p{N}_(].*)$|\b[A-Z]\.$|[a-z]=\s|\b\d{1,2}[a-z]\b/u.test(s) &&
    !/^[a-z]+(?:[ ,:;’']|$)|^[A-Z]\w+(?: [A-Z]\w+){0,3} (?:If|When|The|We|You|It|In|For) |[a-z]{2}[A-Z]{3,}[a-z]/.test(s) &&
    !/^(?:And|But|Or|Which|That|As well as|Moreover|Nevertheless|Additionally|Consequently|Furthermore|Likewise|Yet|After all|Does not|Doesn't|The (?:image|diagram|photo|screenshot))\b/.test(s) &&
    !/^(?:(?:fig(?:ure)?\.?|listing|table|diagram) \d|(?:first|second|third), (?:note|notice)|(?:on the (?:left|right)|one such|where they|if you look at|instead, we)\b)/i.test(s) &&
    !/^(?:authors?:|press enter or click to view|(?:this )?(?:article|section) (?:needs|requires|may require)\b|please help improve\b|citation needed\b)/i.test(s) &&
    !/\b(?:ask (?:it )?on stack overflow|give feedback|edit (?:the|this) page|open an issue|report a (?:bug|problem))\b/i.test(s) &&
    !/^(?:last (?:modified|updated|reviewed)\b|this work (?:is|may be) in the public domain\b|text is available under the creative commons\b)/i.test(s) &&
    !/[\[【]\s*\d+(?:[-–, ]\d+)*\s*[\]】]|(?:^|\s)[…]|\.{3}|[?？:;,，、]$/u.test(s) &&
    !/^(?:\d+\]|[)\]}]|(?:in|as shown in|for) (?:this|the (?:preceding|previous|following)) (?:example|snippet|demo|code|diagram)\b)/iu.test(s) &&
    (s.match(/[\[({]/g)?.length ?? 0) === (s.match(/[\])}]/g)?.length ?? 0)
}

function spans(blocks: Block[]) {
  const segmenter =
    typeof Intl.Segmenter === 'function'
      ? new Intl.Segmenter(undefined, { granularity: 'sentence' })
      : undefined
  const lines: Span[] = []
  for (let block = 0; block < blocks.length; block++) {
    const text = blocks[block].text
    if (text.length < 16 || blocks[block].reviewOnly) continue
    const parts = sentences(text, segmenter)
    for (const raw of parts) {
      // Readability may place a bold card heading immediately before its
      // first sentence. The heading is not a subject or a missing term.
      const heading = blocks[block].hints?.find(t => /^[A-Z][a-z]+(?:[ ,]+[A-Za-z][a-z]+){1,4}$/.test(t) &&
        raw.startsWith(t + ' ') && /^[A-Z][a-z]/.test(raw.slice(t.length + 1)))
      const sentence = heading ? raw.slice(heading.length + 1) : raw
      if (
        sentence.length < (/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(sentence) ? 16 : 30) ||
        sentence.length > 420 ||
        !usable(sentence) ||
        sentence.includes('____') ||
        !/(?:[\p{L}]{2,}\s+){1}|[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]{5}/u.test(sentence) ||
        (sentence.match(/\p{L}/gu)?.length || 0) < sentence.length * 0.52
      )
        continue
      lines.push({ sentence, block })
    }
  }
  return lines
}

const called = /^(?:we|they|researchers|scientists|experts) call (?:this|it|that) (?:the |an? )?([\p{L}\d][\p{L}\d'’-]*(?: [\p{L}\d'’-]+){0,3}):\s+(.+)$/iu

function termsFor(blocks: Block[], lines: Span[]) {
  const dict = new Map<string, Candidate>()
  let links: ReturnType<typeof analyze> = []
  const text = lines.map((x) => x.sentence).join('\n')
  const original = text.toLowerCase()
  const put = (value: string, type: Candidate['type'], score: number) => {
    const term = normalize(value),
      key = lower(term)
    if (
      term.length < 2 ||
      term.length > 54 ||
      (type !== 'marked' && /^[a-z][a-z-]+ [A-Z][a-z]{2,}(?: |$)/.test(term)) ||
      !original.includes(key) ||
      !/\p{L}/u.test(term) ||
      /^[\x22'“”‘’]|[\x22'“”‘’]$/u.test(term) ||
      /[<>{}|\n\r@]|^(?:[^\p{L}\p{N}_]+$|[-.,;:])|[-,;:]$/u.test(term) ||
      term.split(' ').some(word => /^(?:in|of|for|with|is|are|was|or|and|the|they|them|those|our|your|you|us|has|have|that|these|its|their|can|will|also|what|why|how)$/i.test(word)) ||
      boilerplate.test(term) ||
      term.split(' ').length > 4 ||
      /^(?:write|read|work|deploy|plan|create|review|explore|save|open|edit|delete|add|run|this|your|our|try|see|use|check|build|set|choose|step|returned|special|next) /i.test(
        term,
      ) ||
      generic.has(key) || /(?:^| )(?:goals?|answers?|objectives?|purposes?|takeaways?)$/i.test(term) ||
      /^(?:own|full|more|less|most|larger|better|lower|other|few|each|regular|little|several|much|various)\b/i.test(term) ||
      /[:!?]$/.test(term) ||
      STOPWORDS.has(key) ||
      (/^[a-z]{2,3}$/i.test(term) && term !== term.toUpperCase() && type !== 'marked')
    )
      return
    if ((dict.get(key)?.score ?? 0) < score) dict.set(key, { term, type, score })
  }
  for (const { sentence } of lines) {
    const named = sentence.match(called)
    if (named) put(named[1], 'phrase', 86)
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
  for (const name of text.matchAll(
    /\b(?:[A-Z]{2,}[a-z0-9]*|[A-Za-z][\w]*[.][A-Za-z][\w.-]*[\w]|[a-zA-Z]+[A-Z][a-z]+[\w]*)(?!\w)/g,
  ))
    put(name[0], 'name', 67)
  for (const token of text.matchAll(/\b[a-zA-Z]+(?:-[\w]+)+(?:=[\w]+)?\b/g))
    put(token[0], 'name', 64)
  // A statistically frequent pair can straddle a verb or stop mid-concept.
  // Use Compromise's local part-of-speech model to prefer whole noun phrases.
  const nouns = new Set<string>()
  const verbs = new Set<string>()
  const plural = new Set<string>()
  const proper = new Set<string>()
  const adjectives = new Set<string>()
  const compounds = new Map<string, string[]>()
  if (/\b(?:a|an|the|of|is|are|to|in|for|and|if|when|because|by|with|can|must|uses?|requires?)\b/i.test(text)) {
    const tagged = nlp(text).compute('root')
    links = analyze(lines, tagged.document)
    const modifiers = new Set<string>()
    for (const token of tagged.termList()) {
      if (token.tags?.has('Verb')) verbs.add(token.normal)
      if (token.tags?.has('Noun')) nouns.add(token.normal)
      if (token.tags?.has('Plural')) plural.add(token.normal)
      if (token.tags?.has('Adjective')) adjectives.add(token.normal)
      if (token.tags?.has('ProperNoun')) proper.add(token.normal)
      if (token.tags?.has('Comparative') || token.tags?.has('Superlative')) modifiers.add(token.normal)
    }
    const phrases = tagged.match('#Adjective? #Noun+').out('array') as string[]
    for (const raw of phrases) {
      const phrase = raw.replace(/^[("“]+|[),:;.!?”"]+$/gu, '').trim()
      const words = phrase.split(' ')
      if (words.length > 4 || !/^[\p{L}][\p{L}\d -]*$/u.test(phrase) ||
        modifiers.has(lower(words[0])) ||
        words.some(word => STOPWORDS.has(lower(word)) || word.length < 2)) continue
      nouns.add(lower(phrase))
      if (words.length > 1) {
        for (const word of words) {
          const phrases = compounds.get(lower(word)) ?? []
          phrases.push(lower(phrase))
          compounds.set(lower(word), phrases)
        }
      }
      if (words.length === 1 || words.some(word => generic.has(lower(word)))) continue
      const first = original.indexOf(lower(phrase))
      const repeated = first >= 0 && original.indexOf(lower(phrase), first + phrase.length) >= 0
      put(phrase, 'phrase', (repeated ? 67 : 50) + (words.length === 3 ? 3 : 0))
    }
  }
  for (const block of new Set(lines.map(s => s.block))) {
    for (const hint of blocks[block].hints || []) {
      // A named activity can be tagged as a verb even when used as a term.
      if (/^[a-z]+$/.test(hint) && verbs.has(lower(hint)) && !nouns.has(lower(hint)) &&
          !/\bcall the (?:act|action|process|practice) of\b/i.test(blocks[block].text)) continue
      put(hint, 'marked', 90)
    }
  }
  // YAKE ranks expressions from this document and needs neither model downloads nor external services.
  const keys = extractKeywords(text, { limit: 130, maxNgramSize: 3, dedupeThreshold: 1 })
  for (const [rank, key] of keys.entries()) {
    const noun = nouns.has(lower(key.keyword))
    if (
      key.keyword.length < 4 ||
      (!noun && (verbs.has(lower(key.keyword)) || nouns.size > 0)) ||
      (nouns.size >= 5 && !noun && key.ngramSize > 1) ||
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
      25 + Math.min(16, key.occurrences * 4) + 13 / (1 + rank * 0.08) +
        (noun ? key.ngramSize > 1 ? 23 : 7 : 0),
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
  const terms = Array.from(dict.values()).filter(c => {
    const term = lower(c.term)
    return clearPhrase(c.term) && !/[;,:|<>{}\[\]]|^(?:our|your|its|any|some|another|previous|first|last|specific|other|second|third)\b/i.test(term) &&
      !/[A-Z]{2,}[a-z]{3,}[A-Z]|[A-Z]{3,}[a-z]{4,}/.test(c.term) &&
      !/^(?:\w+-(?:back|based|like|only|specific|related|free)|\w+ (?:back|up|out|down))$/i.test(term) &&
      !/^[a-z]+(?:-[a-z]+){2,}$/.test(c.term) &&
      !term.split(' ').slice(1).some(word => verbs.has(word) && !nouns.has(word)) &&
      (!adjectives.has(term) || nouns.has(term) || c.type === 'phrase') &&
      (!verbs.has(term) || c.type === 'marked' || c.type === 'phrase')
  })
  for (const c of terms) {
    const end = lower(c.term).split(' ').at(-1)!
    c.group = /[\u3040-\u30ff\u3400-\u9fff]/u.test(c.term) ? 'cjk' :
      /^\d+ /.test(c.term) ? 'number' : c.term.endsWith(')') ? 'call' :
      /^[A-Z][A-Z\d-]+$/.test(c.term) ? 'acronym' :
      /^[A-Z]/.test(c.term) && proper.has(end) ? 'name' :
      /[.=#_]|[a-z][A-Z]/.test(c.term) ? 'code' :
      plural.has(end) ? 'plural' : 'singular'
  }
  const actions = new Map(links.filter(f => f.kind === 'action').map(f => [f.line, f.detail]))
  return { terms: terms.sort((a, b) => b.score - a.score), links, compounds, actions }
}

function questionFor(line: Span, c: Candidate, compounds: Map<string, string[]>, action?: string): Pick | null {
  const { sentence } = line
  const text = sentence.toLowerCase(),
    key = lower(c.term),
    index = text.indexOf(key)
  if (index < 0 || index !== text.lastIndexOf(key) || key.length > sentence.length * 0.45) return null
  const left = sentence.slice(0, index),
    right = sentence.slice(index + key.length)
  const term = sentence.slice(index, index + key.length)
  if (lower(term) !== key || term.length !== key.length) return null
  // Do not cut a term out of a longer noun phrase in this occurrence.
  const bigger = compounds.get(key.split(' ')[0])
  if (bigger?.some(phrase => {
    const offset = phrase.indexOf(key)
    return offset >= 0 && phrase.length > key.length && index >= offset && text.startsWith(phrase, index - offset)
  })) return null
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
  if (sentence.length > 240 || !clearPhrase(bare(sentence)) || /[;–—]|,\s*(?:i\.e\.|e\.g\.)/i.test(sentence) ||
      /^(?:\w+ \([a-z]+\) [a-z]|You (?:can|could) see\b)/.test(sentence) ||
      /^(?:for instance|note|in addition|by contrast|in contrast|for example|if it|when it|it's|it’s|in other words)\b/i.test(sentence) ||
      /(?:^| )\S{50,}(?: |$)/.test(sentence) || /\b(?:figure|table|step|section) \d/i.test(sentence)) return null
  const subject = /^(?:the |an? )?$/i.test(left)
  if (subject && /^ \w+s (?:of|in|from|for|across|with|on|at|near|around) [^,;]*? (?:is|are|were|was|could|can)\b/i.test(right)) return null
  const definition = subject && right.match(/^ (?:is|are|means|refers to|denotes|stands for) (.{16,145})$/i)
  const namedDefinition = sentence.match(called)
  const description = namedDefinition && lower(namedDefinition[1]) === key ? bare(namedDefinition[2]) :
    definition && bare(definition[1])
  const named = left.match(/^((?:An? |The )?[\p{L}\d -]{4,100}) (?:is|are) (?:sometimes |also )?(?:called|named) (?:an? )?$/iu)
  const afterCall = /^(?:When|Once|After) you (?:call|invoke) $/.test(left) &&
    /^[a-zA-Z_$][\w.$]*(?:\(\))?$/.test(term) && right.match(/^, ([^,;:]{12,132})[.!]$/)
  const pieces = left.match(/^(When you [^,;:]{6,65}), you (?:will |can )?(?:first )?[^,;:]{4,50} into ([a-z]+s) (?:called|named) $/)
  let prompt = ''
  let cue = ''
  if (description && clearPhrase(description) && !/,\s*(?:or|and|so|but)\b/i.test(description) &&
      !/^(?:not|often|also|only|an average|a total|used|a few|the same|one of|part of|that|when|where)\b/i.test(description) &&
      (!/^ (?:is|are)\b/.test(right) || /^(?:an?|the)\b/i.test(description))) {
    cue = description
    prompt = 'Which term does the passage describe as “' + cue + '”?'
  } else if (action && subject && bare(right) === action) {
    cue = action
    prompt = 'Which term comes immediately before “' + cue + '” in the passage?'
  } else if (named && /^[.!]?$/.test(right) && clearPhrase(named[1])) {
    cue = named[1]
    prompt = 'What name does the passage give to “' + cue + '”?'
  } else if (afterCall && clearPhrase(afterCall[1])) {
    cue = afterCall[1]
    prompt = 'Which function does the passage associate with the result “' + cue + '”?'
  } else if (pieces && /^[.!]?$/.test(right)) {
    cue = pieces[1]
    prompt = cue + ', what does the passage call the ' + pieces[2] + '?'
  }
  const direct = !!cue
  if (!direct && (sentence.length > 210 || !/[.!。！]$/.test(sentence) || /[:;]/.test(sentence) ||
      /\b[a-z]+(?:ed|ing) $/.test(left) && c.type !== 'marked' ||
      !left && /^ [A-Z][a-z]/.test(right) ||
      /^ (?:systems?|cycle|idea|(?:data )?types?|version|things?|value|objects?|concepts?|components?)\b/i.test(right) ||
      (c.type === 'word' && (key.length < 5 || /(?:ing|ly|ed)$/i.test(term))) ||
      /^['’]/.test(right) || /['’]$/.test(left))) return null
  if (!direct) prompt = 'Which option completes this quotation exactly? “' + left + '____' + right + '”'
  const score = c.score + (direct ? 55 : 0) + (c.type === 'phrase' && term.includes(' ') ? 17 : 0) +
    (sentence.length >= 55 && sentence.length < 175 ? 10 : 0) - (sentence.length > 175 ? 14 : 0)
  return { ...line, ...c, term, score: direct ? score : Math.min(114, score), prompt, direct, cue }
}

function alternatives(candidate: Pick, region: string, terms: Alternative[], definitions: Set<string>,
  used: Map<string, number>, proof: Evidence) {
  const answer = candidate.term
  const key = lower(answer)
  const start = lower(candidate.sentence).indexOf(key)
  const left = candidate.sentence.slice(0, start)
  const right = candidate.sentence.slice(start + answer.length)
  const length = answer.split(' ').length
  const article = !candidate.direct && left.match(/\b(an?) $/i)
  const groups = terms.filter(t => t.group === candidate.group &&
    Math.abs(t.term.split(' ').length - length) <= 1 && t.term.length <= answer.length * 2 + 4 &&
    answer.length <= t.term.length * 2 + 4 && !mentions(lower(candidate.sentence), lower(t.term)) &&
    (!article || (/^[aeiou]/i.test(t.term) === /^[aeiou]/i.test(answer) &&
      (/^[A-Z]{2}/.test(t.term) === /^[A-Z]{2}/.test(answer)))) &&
    (!/^(?:marked|name)$/.test(candidate.type) || t.type === 'marked' || t.type === 'name' || t.type === 'phrase') &&
    (/^[A-Z]/.test(answer) === /^[A-Z]/.test(t.term) ||
      candidate.direct && (definitions.has(lower(t.term)) || t.type === 'marked' && candidate.type === 'marked')))
  const rank = (other: Alternative) =>
    (candidate.direct && definitions.has(lower(other.term)) ? 32 : 0) +
    (candidate.type === other.type ? 28 : 0) +
    (/^[A-Z]/.test(answer) === /^[A-Z]/.test(other.term) ? 18 : 0) +
    (length === other.term.split(' ').length ? 16 : 0) +
    (/\d/.test(other.term) === /\d/.test(key) ? 10 : 0) +
    (/-/.test(other.term) === /-/.test(key) ? 10 : 0) +
    (other.region === region ? 12 : 0) - Math.abs(other.term.length - key.length) * 0.7 +
    other.score * 0.25 - (used.get(lower(other.term)) || 0) * 22
  const pool = groups.map(t => ({ term: t.term, score: rank(t) })).sort((a, b) => b.score - a.score)
  const choices: string[] = []
  for (const { term } of pool) {
    if (!proof.alternative(candidate.sentence, answer, term, choices) ||
        proof.completes(left, term, right)) continue
    choices.push(term)
    if (choices.length === 2) break
  }
  return choices
}

export function generateQuiz(
  blocks: Block[],
  options: { count?: number; detailsOnly?: boolean; id?: string; title?: string; verifyAgainst?: Block[] } = {},
): Quiz {
  const count = questionCount(blocks, options.count)
  const source = blocks.flatMap(b => sourceBlocks({ ...b, text: normalize(b.text) }))
  const paragraphs = source.map((p) => p.text)
  const lines = spans(source)
  const fullText = (options.verifyAgainst?.map(b => normalize(b.text)) || paragraphs).join('\n')
  const proof = evidence(fullText)
  // Rank every stretch of the text locally. A single global keyword list can
  // crowd out an entire chapter even if all of its sentences were extracted.
  const picks: Pick[] = []
  const facts: ReturnType<typeof analyze> = []
  const details: Detail[] = []
  const vocabulary = new Map<string, Alternative>()
  const regionOf = (i: number) => source[i].section || String(Math.floor(3 * i / source.length))
  const batchSize = 48
  for (let i = 0; i < lines.length; i += batchSize) {
    const batch = lines.slice(i, i + batchSize)
    const { terms, links, compounds, actions } = termsFor(source, batch)
    facts.push(...links)
    for (const line of batch) {
      const rule = ruleQuestion(line, proof)
      if (rule) details.push(rule)
      const text = line.sentence.toLowerCase()
      for (const term of terms) {
        const key = term.term.toLowerCase()
        if (!text.includes(key)) continue
        const option = questionFor(line, term, compounds, actions.get(line))
        if (!option) continue
        if ((vocabulary.get(key)?.score || 0) < term.score)
          vocabulary.set(key, { ...term, term: option.term, region: regionOf(line.block) })
        if (option.direct || !options.detailsOnly) picks.push(option)
      }
    }
  }
  const fallbacks = new Map<string, Pick[]>()
  for (const pick of picks) {
    const other = fallbacks.get(pick.sentence) ?? []
    other.push(pick)
    fallbacks.set(pick.sentence, other)
  }
  for (const detail of [...details, ...pairedQuestions(facts, proof)]) {
    const { line, main, score } = detail
    picks.push({ ...line, score, term: main.choices[main.answer], type: 'phrase',
      prompt: main.prompt, direct: true, detail })
  }
  const ranked = picks.sort((a, b) => b.score - a.score || a.block - b.block)
  const terms = Array.from(vocabulary.values())
  const definitions = new Set(picks.filter((x) => x.direct).map((x) => lower(x.term)))
  const selected: { pick: Pick; main: Exercise; words: Set<string> }[] = []
  const used = new Set<string>()
  const seenChoices = new Map<string, number>()
  const rejected = new Set<Pick>()
  // Check uniqueness lazily against the full reading, including unselected
  // passages. Those other passages never contribute terms or explanations.
  const sections = new Set(source.map(b => b.section || ''))
  const section = (p: Pick) => source[p.block].section || ''
  const band = (p: Pick) => Math.floor(p.block * count / source.length)
  // Reserve one place for each section when possible. With fewer slots or
  // no headings, spread picks across consecutive ranges of the reading.
  const regions = sections.size > 1 && sections.size <= count ? [section, band] : [band]
  const family = (p: Pick) => p.detail?.kind ?? (p.direct ? p.prompt.split(' ').slice(0, 2).join(' ') : 'cloze')
  const kinds = new Map<string, number>()
  const words = new Map<string, Set<string>>()
  const complete = (pick: Pick): Exercise | undefined => {
    if (pick.detail) return pick.detail.main
    if (pick.cue && !proof.supports(pick.sentence, pick.cue, pick.term)) return
    const choices = alternatives(pick, regionOf(pick.block), terms, definitions, seenChoices, proof)
    if (!choices.length) return
    const start = pick.sentence.indexOf(pick.term)
    const blank = pick.direct ? undefined : {
      left: pick.sentence.slice(0, start), right: pick.sentence.slice(start + pick.term.length),
    }
    return proof.verified(pick.sentence, exercise(pick.prompt, pick.term, choices, pick.sentence), blank)
  }
  // Give strong relationships priority over filling every region with blanks.
  // Spend the first pass on different kinds of questions, then cover gaps.
  const rounds = [regions[0], ...regions, (p: Pick) => p.block, (p: Pick) => p.sentence]
  for (const [pass, region] of rounds.entries()) {
    const covered = new Set(selected.map(x => region(x.pick)))
    for (const pick of ranked) {
      if (selected.length >= count) break
      const previous = kinds.get(family(pick)) || 0
      if (rejected.has(pick) || covered.has(region(pick)) || used.has(lower(pick.term)) ||
        (!pass && previous) ||
        (pass < rounds.length - 1 && previous >= Math.ceil(count / 3)) ||
        (!pick.direct && (pass < rounds.length - 2 || previous >= Math.min(2, Math.ceil(count / 3)))) ||
        selected.some(x => x.pick.sentence === pick.sentence || lower(x.pick.prompt) === lower(pick.prompt))) continue
      if (!proof.uniqueInReading(pick.sentence)) continue
      const content = words.get(pick.sentence) ?? keywords(pick.sentence)
      words.set(pick.sentence, content)
      if (selected.some(x => similarity(x.words, content) >= 0.65)) continue
      const main = complete(pick)
      if (!main) {
        rejected.add(pick)
        continue
      }
      // A two-way matching pair should not give away its own answer on
      // the next question. Keep the inverse for follow-up practice.
      if (pick.detail && selected.some(x => x.pick.detail?.kind === pick.detail?.kind &&
        main.choices.length === x.main.choices.length && main.choices.every(t => x.main.choices.includes(t)))) continue
      covered.add(region(pick))
      used.add(lower(pick.term))
      kinds.set(family(pick), previous + 1)
      for (const term of main.choices) {
        const key = lower(term)
        seenChoices.set(key, (seenChoices.get(key) || 0) + 1)
      }
      selected.push({ pick, main, words: content })
    }
  }
  if (!selected.length)
    throw new Error(
      options.detailsOnly
        ? 'No detailed questions found. Choose passages with clear relationships or turn off “Detailed questions only”.'
        : 'No reliable questions found. Choose more passages with distinct sentences and concepts.',
    )
  const questions: Question[] = selected
    .sort((a, b) => a.pick.block - b.pick.block)
    .map(({ pick, main }) => {
      let followUp = pick.detail?.followUp
      if (!followUp) {
        const other = (fallbacks.get(pick.sentence) ?? [])
          .filter(p => p.prompt !== main.prompt && proof.distinct(p.term, pick.term) && !lower(p.term).includes(lower(pick.term)) &&
            !lower(pick.term).includes(lower(p.term)) &&
            (p.direct || (pick.direct && (p.type === 'marked' || p.type === 'name' || p.type === 'phrase'))))
          .sort((a, b) => b.score - a.score)
        for (const candidate of other) {
          followUp = complete(candidate)
          if (followUp) break
        }
      }
      return { id: 'q-' + label(pick.sentence), ...main, quote: pick.sentence, followUp }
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

export function generateSelection(blocks: Block[], scope: Scope, id?: string, title?: string) {
  const selected = selectedBlocks(blocks, scope)
  if (!selected.length) throw new Error('The selected passages are unavailable. Choose passages again.')
  // Keep a focused session separate from the full article's review schedule.
  const custom = scope.passages || scope.count || scope.detailsOnly
  const quizId = id && custom
    ? id.slice(0, 68) + '-' + label(JSON.stringify([scope.count, selected.map(b => b.text)]) + (scope.detailsOnly ? ':details' : ''))
    : id
  return generateQuiz(selected, { id: quizId, count: scope.count, title, detailsOnly: scope.detailsOnly, verifyAgainst: blocks })
}
