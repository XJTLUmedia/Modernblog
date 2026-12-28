import { label } from './identity'
import nlp from 'compromise/two'
import { extractKeywords } from 'yake-ts'
import { STOPWORDS } from 'yake-ts/stopwords/en'
import { normalize, parseQuiz, type Exercise, type Question, type Quiz } from './model'
import { analyze, exercise, keywords, pairedQuestions, ruleQuestion, similarity, type Detail, type Span } from './details'
import { questionCount, selectedBlocks, sourceBlocks, type Block, type Scope } from './source'

export type { Block } from './source'
type Candidate = {
  term: string
  type: 'marked' | 'name' | 'phrase' | 'word'
  score: number
}
type Pick = Span & Candidate & { prompt: string; direct: boolean; detail?: Detail; carrier?: boolean }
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
  // Segmenter can split a footnote after its opening bracket. Trim only the edges
  // so the remaining sentence still occurs verbatim in its source paragraph.
  return parts.flatMap(s => s.split(/\s+•(?:\s+|$)/u)).map((s) => s.replace(/^(?:(?:\[\d+\]|\d+\])\s*)+/u, '')
    .replace(/\s*(?:\[\d+\]|\[)+$/u, '').trim())
}

function usable(s: string) {
  return !boilerplate.test(s) &&
    !/^(?:to|and|but|or|of|for|from|with|which|that|as well as) /.test(s) &&
    !/^(?:(?:fig(?:ure)?\.?|listing|table|diagram) \d|(?:first|second|third), (?:note|notice)|(?:on the (?:left|right)|one such|where they|if you look at|instead, we)\b)/i.test(s) &&
    !/^(?:authors?:|press enter or click to view|(?:this )?(?:article|section) (?:needs|requires|may require)\b|please help improve\b|citation needed\b)/i.test(s) &&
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
    if (text.length < 16) continue
    const parts = sentences(text, segmenter)
    for (const [i, sentence] of parts.entries()) {
      if (
        sentence.length < (/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(sentence) ? 16 : 30) ||
        sentence.length > 420 ||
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
  if (/\b(?:a|an|the|of|is|are|to|in|for|and|if|when|because|by|with|can|must|uses?|requires?)\b/i.test(text)) {
    const tagged = nlp(text).compute('root')
    links = analyze(lines, tagged.document)
    const modifiers = new Set<string>()
    for (const token of tagged.termList()) {
      if (token.tags?.has('Verb')) verbs.add(token.normal)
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
      (!noun && verbs.has(lower(key.keyword))) ||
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
  return { terms: Array.from(dict.values()).sort((a, b) => b.score - a.score), links }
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
  const namedDefinition = sentence.match(called)
  const description = namedDefinition && lower(namedDefinition[1]) === key
    ? bare(namedDefinition[2]) : definition && bare(definition[1])
  // A code operator such as Python’s “is” can be mistaken for a definition.
  if (description && /^(?:and|or|but|is|are)\b/i.test(description)) return null
  const direct =
    !!description &&
    description.length > 16 && description.length <= 180 && !/[;]/.test(description) &&
    (!/^ (?:is|are)\b/i.test(right) || /^(?:an?|the|when|where|what)\b/i.test(description)) &&
    !/^(?:not|also|often|usually|sometimes|typically|used|one of|always|very|just|only|still|that|our|your|the same|a good way|a way to|itself|and|or|but|the following|part of|easy to|hard to|difficult to|to|[a-z]+ing (?:us|you|it))\b/i.test(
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
  const carrier = left.match(
    /^(The [\p{L}-]+(?: [\p{L}-]+)?) (can|must|may|should) ([a-z]+) an? [\p{L}-]+ (?:called|named) ((?:an? )?[\w.-]+)( back)? in an? $/iu,
  )
  const container = carrier && right.match(/^ ([\p{L}-]+)\.?$/u)
  const purpose = /^(?:choose|select|use|enable|press|run|call|install|add|set|open) $/i.test(left)
    && right.match(/^ to ([a-z]+ .{8,110})\.?$/i)
  // A single conditional can still support a focused question even if
  // there is no second outcome to pair it with.
  const conditional = left.match(
    /^((?:If|When|Once|After|Before) (?!it |they |this |these |those )[^,;:]{6,95}), ((?:the |a |an )?[\w.-]+(?: [\w.-]+){0,3}) (uses|returns|sends|stores|checks|loads|creates|requires|removes|displays|receives|calls|generates|selects|reads|writes) (?:an? |the )?$/i,
  )
  const actionGoal = left.match(/^((?:The |A |An )?[\w.-]+(?: [\w.-]+){0,3}) (uses|sends|stores|checks|loads|creates|calls|selects) (?:an? |the )?$/)
  const goal = actionGoal && right.match(/^ to ([a-z]+ [^,;:]{6,90})\.?$/)
  const actionName = /^\.$/.test(right) && left.match(/^(?:We|They|Researchers|Scientists) call the (?:act|action|process|practice) of ([\w -]{5,100}) $/i)
  const calledThing = /^\.$/.test(right) && left.match(/^When ([^,]{8,75}), (?:you|we) (?:will |can )?(?:first )?.{5,75} into ([\w-]+s) (?:called|named) $/i)
  const notation = /^The $/i.test(left) && c.type === 'marked' &&
    right.match(/^ (syntax|operator|function|method|command|option) (?:allows|lets|enables) (?:us|you) (?:to )?(.{8,120})$/i)
  const feature = !left && c.type === 'marked' && right.match(/^ ((?:[A-Z][\w.-]+ )?(?:allows|lets|provides|supports|enables|prevents|helps) .{12,150})$/)
  const withClause = /^(?:with|under|using) $/i.test(left) && right.match(/^,\s+(.+)$/)
  const instruction = /^(?:by contrast, |in contrast, |the )?$/i.test(left) &&
    right.match(/^ (tells|instructs|requires|allows|enables) ((?:a|an|the) [\w -]{2,40}) to (.{8,120})$/i)
  const action = /^(?:the |an? )?$/i.test(left) &&
    right.match(/^ ((?:prevents|requires|stores|controls|reduces|determines|specifies|represents|returns|protects|blocks|identifies|limits|causes|produces|manages|contains|converts|provides|performs|defines|increases|records|tracks|creates|removes|calculates|generates|sends) .{9,125})$/i)
  let relation = ''
  if (named && right.trim().length > 8 && !/[,;:]/.test(right))
    relation = 'Which ' + named[4] + ' ' + named[2] + ' ' + named[1].replace(/^The /, 'the ') + ' ' + named[3] + ' ' + bare(right) + '?'
  else if (carrier && container)
    relation = 'In which ' + container[1] + ' ' + carrier[2] + ' ' + carrier[1].replace(/^The /, 'the ') +
      ' ' + carrier[3] + ' ' + carrier[4] + (carrier[5] || '') + '?'
  else if (conditional && /^(?:\.?| (?:on|in|for|from|with|as) [^,;:]{3,70}\.?)$/.test(right) &&
    !/^(?:it|this|they|he|she|we|you|these|those)\b/i.test(conditional[2]))
    relation = conditional[1] + ', what does ' + conditional[2] + ' ' + conditional[3].slice(0, -1) +
      (bare(right) ? ' ' + bare(right) : '') + '?'
  else if (goal && actionGoal && !/^(?:it|this|they|he|she|we|you|these|those)\b/i.test(actionGoal[1]))
    relation = 'What does ' + actionGoal[1].replace(/^(?:The|An?)\b/, s => s.toLowerCase()) + ' ' +
      actionGoal[2].slice(0, -1) + ' to ' + bare(goal[1]) + '?'
  else if (actionName && c.type === 'marked')
    relation = 'What is the term for ' + actionName[1] + '?'
  else if (calledThing && c.type === 'marked')
    relation = 'When ' + calledThing[1] + ', what are the ' + calledThing[2] + ' called?'
  else if (notation)
    relation = 'Which ' + notation[1] + ' lets you ' + bare(notation[2]) + '?'
  else if (purpose)
    relation = 'What should you ' + lower(left) + ' to ' + bare(purpose[1]) + '?'
  else if (feature && /^[A-Z]/.test(feature[1]))
    relation = 'Which feature does this describe? “' + feature[1] + '”'
  else if (withClause && withClause[1].length > 20 && /^(?:a |an |the )/i.test(withClause[1]))
    relation = withClause[1][0].toUpperCase() + withClause[1].slice(1) + ' Which setting applies?'
  else if (instruction)
    relation = 'What ' + instruction[1] + ' ' + instruction[2] + ' to ' + bare(instruction[3]) + '?'
  else if (action && !/\b(?:it|this|that|them|its|these|those|above|below)\b/i.test(action[1]))
    relation = 'What ' + bare(action[1]) + '?'
  const prompt =
    relation ||
    (direct && /^means\b/i.test(right.trim())
      ? 'Which term means “' + String(description).replace(/^that /i, '') + '”?'
      : direct
        ? 'Which term describes ' + description + '?'
        : 'Which term completes the passage? “' + left + '____' + right + '”')
  if (!relation && !direct && (/^(?:it|they|this|that|these|those|he|she|if it|when it|here|as a result|for example)\b/i.test(sentence) ||
    /\b(?:that[’']s|this|these|those|the above|the following|as shown|in this case)\b/i.test(sentence) ||
    (!left && /^ (?:You|The|In|It|When|If|We|For) /u.test(right)) ||
    sentence.length > 220 || (c.type === 'word' && (key.length < 5 || /(?:ing|ly|ed)$/i.test(term))))) return null
  const score =
    c.score +
    (direct ? 53 : 0) +
    (c.type === 'phrase' && term.includes(' ') ? 17 : 0) +
    (relation ? container ? 59 : 68 : 0) +
    (line.context ? 4 : 0) +
    (sentence.length >= 55 && sentence.length < 175 ? 10 : 0) +
    (direct && /^(?:an? |the |a type of )/i.test(String(description)) ? 9 : 0) -
    (sentence.includes(';') || sentence.length > 210 ? 13 : 0) -
    (/^(?:it|they|if it|this|that|by contrast|as a result|for example|in addition)\b/i.test(sentence)
      ? 14
      : 0) -
    (/\b(?:it|this|that|these|which)\b/i.test(right) && right.length < 38 ? 8 : 0) -
    (/(?:ing|ly|ed)$/i.test(term) && c.type === 'word' ? 13 : 0)
  return { ...line, ...c, term, score: direct || relation ? score : Math.min(114, score),
    prompt, direct: direct || !!relation, carrier: !!container }
}

function alternatives(candidate: Pick, region: string, terms: Alternative[], definitions: Set<string>, used: Map<string, number>) {
  const key = lower(candidate.term),
    source = lower(candidate.sentence)
  const distance = (other: Candidate) => {
    const paired = (t: Candidate) => t.type === 'marked' || t.type === 'name'
    const isCapital = (v: string) => /^[A-Z]/.test(v)
    return (
      (candidate.direct && definitions.has(lower(other.term)) ? 18 : 0) +
      (/s$/i.test(candidate.term) === /s$/i.test(other.term) ? 14 : 0) +
      (/\(|\)/.test(candidate.term) === /\(|\)/.test(other.term) ? 24 : 0) +
      (/^[A-Z]{2,}$/.test(candidate.term) === /^[A-Z]{2,}$/.test(other.term) ? 16 : 0) +
      (isCapital(candidate.term) === isCapital(other.term) ? 16 : 0) +
      (candidate.type === other.type ? 35 : paired(candidate) === paired(other) ? 13 : 0) +
      (/^[a-z]+\s/i.test(candidate.term) === /^[a-z]+\s/i.test(other.term) ? 7 : 0) +
      (key.split(' ').length === other.term.split(' ').length ? 12 : 0) +
      (/\d/.test(other.term) === /\d/.test(key) ? 7 : 0) +
      (/-/.test(other.term) === /-/.test(key) ? 5 : 0) -
      Math.abs(other.term.length - key.length) * 0.7 +
      other.score * 0.25 - (used.get(lower(other.term)) || 0) * 36
    )
  }
  const prompt = candidate.prompt.toLowerCase()
  const pool = terms
    .filter((t) => {
      const term = lower(t.term)
      return (
        (candidate.direct || /^[A-Z]/.test(candidate.term) === /^[A-Z]/.test(t.term)) &&
        (!candidate.carrier || (t.type === 'marked' || t.type === 'name') && /^[A-Z]/.test(candidate.term) === /^[A-Z]/.test(t.term)) &&
        (!/^\d+ /.test(candidate.term) || /^\d+ /.test(t.term)) &&
        !source.includes(term) &&
        !term.includes(key) &&
        !key.includes(term) &&
        (!/(?:ly|ed)$/i.test(t.term) || definitions.has(term)) &&
        !prompt.includes(term)
      )
    })
    .map(t => ({ ...t, rank: distance(t) }))
  // Prefer a different part of the reading when two plausible alternatives
  // score similarly. Never look beyond the chosen passages for a distractor.
  const choices: string[] = []
  const regions = new Set([region])
  while (choices.length < 2) {
    let best: Alternative | undefined
    let score = -Infinity
    for (const other of pool) {
      const rank = other.rank + (regions.has(other.region) ? 0 : 14)
      if (rank <= score || choices.some(t => lower(t).includes(lower(other.term)) || lower(other.term).includes(lower(t)))) continue
      best = other
      score = rank
    }
    if (!best) break
    choices.push(best.term)
    regions.add(best.region)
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
    const { terms, links } = termsFor(source, batch)
    facts.push(...links)
    for (const line of batch) {
      const rule = ruleQuestion(line)
      if (rule) details.push(rule)
      const text = line.sentence.toLowerCase()
      for (const term of terms) {
        const key = term.term.toLowerCase()
        if (!text.includes(key)) continue
        if ((vocabulary.get(key)?.score || 0) < term.score)
          vocabulary.set(key, { ...term, region: regionOf(line.block) })
        const option = questionFor(line, term)
        if (option && (option.direct || !options.detailsOnly)) picks.push(option)
      }
    }
  }
  const fallbacks = new Map<string, Pick[]>()
  for (const pick of picks) {
    const other = fallbacks.get(pick.sentence) ?? []
    other.push(pick)
    fallbacks.set(pick.sentence, other)
  }
  for (const detail of [...details, ...pairedQuestions(facts)]) {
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
  const fullText = (options.verifyAgainst?.map(b => normalize(b.text)) || paragraphs).join('\n')
  const unique = new Map<string, boolean>()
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
    const choices = alternatives(pick, regionOf(pick.block), terms, definitions, seenChoices)
    if (!choices.length || (choices.length < 2 && !pick.direct && pick.type !== 'marked')) return
    const explanation = pick.direct ? pick.sentence :
      pick.context && !selected.some((x) => x.pick.sentence === pick.context) ? pick.context :
        'The missing wording is “' + pick.term + '”.'
    return exercise(pick.prompt, pick.term, choices, explanation)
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
      if (!unique.has(pick.sentence)) {
        const at = fullText.indexOf(pick.sentence)
        unique.set(pick.sentence, at >= 0 && fullText.indexOf(pick.sentence, at + 1) < 0)
      }
      if (!unique.get(pick.sentence)) continue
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
          .filter(p => p.prompt !== main.prompt && !lower(p.term).includes(lower(pick.term)) &&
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
