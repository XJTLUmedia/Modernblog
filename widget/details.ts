import type { Term } from 'compromise/misc'
import jaccard from 'wink-distance/src/set-jaccard.js'
import { STOPWORDS } from 'yake-ts/stopwords/en'
import { label } from './identity'
import { clearPhrase, mentions, type Evidence } from './evidence'
import type { Exercise } from './model'

export type Span = { sentence: string; block: number }
type Kind = 'condition' | 'sequence' | 'reason' | 'purpose' | 'method' | 'setting' | 'definition' | 'action'
type Link = {
  line: Span
  kind: Kind
  cue: string
  detail: string
  score: number
  form?: 'instruction' | 'statement'
}
export type Detail = {
  line: Span
  kind: Kind | 'limit' | 'contrast' | 'change' | 'proportion' | 'reduction'
  score: number
  main: Exercise
  followUp?: Exercise
}

const bare = (s: string) => s.replace(/[.!?]+$/, '').trim()
const lower = (s: string) => s.toLowerCase()
const sentenceCase = (s: string) => s.replace(/^[a-z](?=[a-z ]|$)/, c => c.toUpperCase())
const dependent = /^(?:it|there|this|that|these|those|they|we|i|he|she|such|here|then|also|for example|in this|as (?:a result|shown)|one (?:of|such)|another|instead|however|on the (?:left|right)|the (?:former|latter))\b/i
const vague = /\b(?:this|that|these|those|above|below|following|preceding|previous|next) (?:one|example|step|section|chapter|tutorial|article|process|case|code|snippet|figure|diagram|table|way|page|command|approach|method)\b/i

export function keywords(text: string): Set<string> {
  const words = lower(text).match(/[\p{L}\d]+(?:[-_.=][\p{L}\d]+)*/gu) || []
  return new Set(words.filter(s => !STOPWORDS.has(s) && (s.length > 1 || /\d/.test(s))))
}

export function similarity(a: Set<string>, b: Set<string>): number {
  return a.size && b.size ? 1 - jaccard(a, b) : 0
}

// Distinct prompts use independent, deterministic answer positions. Keep the
// source fingerprint stable across imports, exports and scheduled reviews.
export function exercise(prompt: string, answer: string, options: string[], explanation: string): Exercise {
  const choices = options.slice()
  const index = parseInt(label(prompt + '|' + answer), 36) % (choices.length + 1)
  choices.splice(index, 0, answer)
  return { prompt, choices, answer: index, explanation }
}

function cleanClause(text: string) {
  return text.length >= 6 && text.length <= 155 && clearPhrase(text) && !dependent.test(text) &&
    !vague.test(text) && !/\b(?:these|those|this|here|there|either of|one of them|itself|above|below)\b|[:;!?{}<>\[\]…]|(?:\s|^)(?:it|them|etc)$/i.test(text)
}

// Only use an explicit pair of rates. A percentage-point change is the
// difference of the rates, including when the text uses decimal commas.
function changeQuestion(line: Span): Detail | undefined {
  const match = bare(line.sentence).match(
    /^((?:(?:the|an?) )?[a-z][\w-]*(?: [\w-]+){0,7})(?:, [^,;]{3,80},)? (increased|rose|grew|decreased|dropped|fell|declined) from (\d{1,3}(?:[.,]\d{1,2})?)\s*% to (\d{1,3}(?:[.,]\d{1,2})?)\s*%(?: (?:in|during|over|by|between|after|for|within) [^,;%]{2,65})?$/i,
  )
  if (!match) return
  const [, subject, verb, start, end] = match
  if (dependent.test(subject) || /\b(?:not|never|hardly|if|whether|and|or|but|only|almost|nearly|approximately)\b/i.test(subject)) return
  const value = (s: string) => Math.round(Number(s.replace(',', '.')) * 100)
  const from = value(start), to = value(end)
  const up = /^(?:increased|rose|grew)$/i.test(verb)
  if (from > 10000 || to > 10000 || from === to || (to > from) !== up) return
  const delta = Math.abs(to - from)
  const number = (n: number) => String(n / 100)
  const points = (n: number) => number(n) + (n === 100 ? ' percentage point' : ' percentage points')
  const change = up ? 'increase' : 'decrease'
  const result = number(to) + '%'
  const explanation = 'Subtract the smaller rate from the larger one. ' + number(Math.max(from, to)) + ' − ' +
    number(Math.min(from, to)) + ' = ' + number(delta) + '. This is a change in percentage points.'
  const wrong = [...new Set([from, to, Math.round(delta / 2), delta * 2])]
    .filter(x => x > 0 && x !== delta && x <= 10000).slice(0, 2)
  if (!wrong.length) return
  return {
    line, kind: 'change', score: 225,
    main: exercise('“' + line.sentence + '” How large was the ' + change + ' in percentage points?',
      points(delta), wrong.map(points), explanation),
    followUp: exercise('A rate starts at ' + number(from) + '%. After ' + (up ? 'an ' : 'a ') + change +
      ' of ' + points(delta) + ', what is the new rate?', result,
      [...new Set([from, delta, from + (from - to)])].filter(x => x >= 0 && x <= 10000 && x !== to).slice(0, 2)
        .map(x => number(x) + '%'), number(from) + (up ? ' + ' : ' − ') + number(delta) + ' = ' + number(to) + '.'),
  }
}

// Apply a reported share to a clearly hypothetical cohort. Restrict the
// subject and verb so estimates, ranges and compound outcomes stay intact.
function proportionQuestion(line: Span): Detail | undefined {
  const match = bare(line.sentence).match(
    /^(?:the (?:results|data|findings) (?:show|showed|indicate|indicated) that )?(?:about |approximately |roughly )?([1-9]\d?)\s*% of (?:the )?(students|adults|people|learners|participants|respondents|users|patients|households|schools|workers|customers|voters|teachers) (.{6,175})$/i,
  )
  if (!match) return
  const [, raw, group, rest] = match
  const outcome = rest.split(/,? (?:with|and|while|whereas|compared (?:to|with)) \d+%/i)[0]
  if (!/^(?:appreciate|prefer|use|have|choose|take|believe|attend|support|receive|report|agree|live|work|study|rely on|participate in|complete|own|need|want|know|consider|value|find) /i.test(outcome) ||
    /[;,%:()\d]|\b(?:it|this|those|they|there|above|below)\b/i.test(outcome) || outcome.length > 105) return
  const n = Number(raw)
  const alternatives = [...new Set([n, 2 * (100 - n), 200 - n, 100])].filter(x => x !== 2 * n).slice(0, 2)
  return {
    line, kind: 'proportion', score: 210,
    main: exercise('If exactly ' + n + '% of 200 ' + lower(group) + ' ' + outcome +
      ', how many ' + lower(group) + ' is that?',
      String(2 * n), alternatives.map(String),
      'The reported share is ' + n + ' per 100. For 200, double that count to get ' + 2 * n + '.'),
    followUp: exercise('In a group of 200 ' + lower(group) + ', what percentage do ' + 2 * n + ' ' + lower(group) + ' represent?',
      n + '%', [100 - n, Math.round(n / 2), Math.round((100 + n) / 2)].filter((x, i, a) => x !== n && x > 0 && x < 100 && a.indexOf(x) === i)
        .slice(0, 2).map(x => x + '%'), 2 * n + ' ÷ 200 × 100 = ' + n + '%.'),
  }
}

// Reverse an explicitly reported factor (not a percentage or an absolute
// decrease). Keep the time unit from the source in every option.
function reductionQuestion(line: Span): Detail | undefined {
  const match = bare(line.sentence).match(
    /^([\p{L}][\p{L}\d -]{4,72}) (?:took|takes|required|requires) (?:about |approximately |roughly )?([1-9]\d{0,4}) (seconds|minutes|hours|days|weeks|months|years), (?:resulting in|representing|giving|yielding) (?:an? )?(?:([2-9]|[1-9]\d)[- ](?:fold|factor) reduction|reduction by a factor of ([2-9]|[1-9]\d))$/iu,
  )
  if (!match || !cleanClause(match[1]) || /\b(?:not|neither|never|but|or|if|only|before|after)\b/i.test(match[1])) return
  const [, , raw, unit] = match
  const time = Number(raw), factor = Number(match[4] || match[5])
  const original = time * factor
  const duration = (n: number) => n + ' ' + (n === 1 ? unit.slice(0, -1) : unit)
  const options = [...new Set([time + factor, time, original - time, original * factor])]
    .filter(n => n !== original).slice(0, 2).map(duration)
  const explanation = 'The new duration is 1/' + factor + ' of the original. Multiply ' + duration(time) +
    ' by ' + factor + ' to get ' + duration(original) + '.'
  return {
    line, kind: 'reduction', score: 215,
    main: exercise('“' + line.sentence + '” If the new duration is exactly ' + duration(time) +
      ', what was the original duration?', duration(original), options, explanation),
    followUp: exercise('A task now takes ' + duration(time) + ' instead of ' + duration(original) +
      '. How much time was saved?', duration(original - time),
      [...new Set([original, time, original + time])].filter(n => n !== original - time).slice(0, 2).map(duration),
      'Subtract the new duration from the original. ' + original + ' − ' + time + ' = ' + duration(original - time) + '.'),
  }
}

// A direct comparison or threshold provides its own alternatives, even in a
// short selection with no other facts to pair it with.
export function ruleQuestion(line: Span, proof: Evidence): Detail | undefined {
  if (!clearPhrase(bare(line.sentence))) return
  const timing = bare(line.sentence).match(
    /^Only (after|before) ([^,;:]{5,80}), ((?:[Tt]he |[Aa]n? )?[\p{L}-]+(?: [\p{L}-]+){0,4}) (can|may|must|will) ([a-z][^,;:]{5,120})$/u,
  )
  if (timing) {
    const [, relation, event, actor, verb, action] = timing
    if (cleanClause(event) && cleanClause(action) && !dependent.test(actor) &&
        !/\b(?:not|never|unless|cannot|before|after|until|if|when|or)\b/i.test(actor + ' ' + action + ' ' + event)) {
      const other = relation === 'after' ? 'before' : 'after'
      const task = actor + ' ' + verb + ' ' + action
      if (!proof.uniqueInReading(task)) return
      return {
        line, kind: 'sequence', score: 213,
        main: exercise('According to the passage, when ' + verb + ' ' + actor.replace(/^(?:The|An?)\b/, lower) +
          ' ' + action + '?', 'Only ' + relation + ' ' + event,
          ['Only ' + other + ' ' + event, 'Either before or after ' + event], line.sentence),
        followUp: exercise('“' + line.sentence + '” Does the rule permit the action ' + other + ' ' + event + '?',
          'No', ['Yes'], 'The timing is restricted to ' + relation + ' ' + event + '.'),
      }
    }
  }
  if (/\breduction\b/i.test(line.sentence)) {
    const reduction = reductionQuestion(line)
    if (reduction) return reduction
  }
  if (line.sentence.includes('%')) {
    const quantitative = changeQuestion(line) || proportionQuestion(line)
    if (quantitative) return quantitative
  }
  const contrast = bare(line.sentence).match(
    /^Unlike ((?:[\w-]+ ){0,4}[\w-]+), ((?:[\w-]+ ){0,4}[\w-]+) (is|are) (guaranteed|required|allowed|designed|able|unable) to ([^,;:]{6,115})$/i,
  )
  if (contrast) {
    const [, other, subject, , modifier, action] = contrast
    const term = (s: string) => lower(s).replace(/^(?:an?|the) /, '')
    // A trailing prepositional phrase may repeat the subject. Keep a
    // contiguous quoted prefix and leave the full qualification in feedback.
    let rest = modifier + ' to ' + action
    if (mentions(lower(rest), term(subject))) {
      const head = rest.split(/ (?:for|during|within|with|in|under) (?:the |that |its )/i)[0]
      if (head.length < 24 || !clearPhrase(head)) return
      rest = head
    }
    if (!proof.distinct(subject, other) || !proof.supports(line.sentence, rest, subject) ||
      dependent.test(subject) || dependent.test(other) || [subject, other].some(t => lower(rest).includes(term(t)))) return
    const prompt = 'In the passage’s comparison, which subject is described as “' + rest + '”?'
    return { line, kind: 'contrast', score: 202,
      main: exercise(prompt, sentenceCase(subject), [sentenceCase(other)], line.sentence) }
  }
  // Nearby values are possible inputs to a stated bound, never quotations.
  const match = bare(line.sentence).match(
    /^(.{3,76}?) (is|are) ([a-z][a-z -]{1,28}?) (?:while|if|when|only if|only when|as long as) (?:its|their|the) ([a-z][a-z -]{0,28}?) (?:is|remains|stays) (under|below|less than|at most|no more than|over|above|more than|at least|no less than) ([1-9]\d{0,6}) (seconds|minutes|hours|days|weeks|months|years|bytes|kilobytes|megabytes|gigabytes|meters|kilometers|degrees|percent|pixels|points|milliseconds|requests|items)$/i,
  )
  if (!match) return
  const [, subject, , state, , comparison, raw, unit] = match
  if (!cleanClause(subject) || /[,;]|\b(?:and|or|but|unless|not|never)\b/i.test(subject + ' ' + state)) return
  const n = Number(raw)
  if (n < 4 || n > 999999) return
  const smaller = /^(?:under|below|less than|at most|no more than)$/i.test(comparison)
  const inclusive = /^(?:at |no )/i.test(comparison)
  const sign = smaller ? -1 : 1
  const value = (delta: number) => (n + sign * delta) + ' ' + unit
  const cutoff = value(0)
  const rule = 'The stated condition is “' + comparison + ' ' + cutoff + '”.'
  const yes = 'Yes, the limit includes ' + cutoff
  const no = 'No, the limit excludes ' + cutoff
  return {
    line, kind: 'limit', score: 230,
    main: exercise('“' + line.sentence + '” Which value satisfies the stated limit?',
      value(inclusive ? 0 : 1), [value(inclusive ? -2 : 0), value(-1)], rule + ' ' +
        (inclusive ? 'The cutoff itself qualifies.' : 'The cutoff itself does not qualify.')),
    followUp: exercise('Does a value of exactly ' + cutoff + ' satisfy the condition “' + comparison + ' ' + cutoff + '”?',
      inclusive ? yes : no, [inclusive ? no : yes], rule),
  }
}

const spelling = (terms: Term[]) => terms.map(t => t.pre + t.text + t.post).join('').trim()

// Both sides of a relation must be literal, contiguous pieces of one sentence.
// Never conjugate a guessed verb or turn a fragment into an English question.
function relation(line: Span, tokens: Term[]): Link | undefined {
  const full = bare(line.sentence)
  if (full.length > 245 || /[;:{}<>–—]|\b(?:e\.g\.|i\.e\.|etc\.|fig\.)/i.test(full) ||
      !clearPhrase(full) || vague.test(full)) return
  const link = (kind: Kind, cue: string, detail: string, score: number): Link | undefined => {
    if (!cleanClause(detail) || !clearPhrase(cue) || cue.length > 140 ||
        !full.includes(cue) || !full.includes(detail) || /\b(?:it|they|them|their|its|he|she|we|our)\b/i.test(cue)) return
    if (kind === 'condition' || kind === 'sequence') {
      // Do not combine instructions with reported consequences. A modal
      // recommendation has the same role as an instruction.
      const first = tokens.find(t => detail.startsWith(t.text + ' '))
      const imperative = first?.tags?.has('Verb') && !first.tags.has('Gerund') && !first.tags.has('Plural')
      const instruction = imperative || /^(?:always|never|you (?:must|should|need to|have to)) /i.test(detail)
      return { line, kind, cue, detail, score, form: instruction ? 'instruction' : 'statement' }
    }
    return { line, kind, cue, detail, score }
  }

  const prefix = full.match(/^((If|When|Once|Whenever|After|Before|Because) [^,]{5,120}), (?:then )?(.{6,155})$/i)
  const suffix = !prefix && full.match(/^([^,]{6,145}?) ((because|if|when|once|whenever|after|before) .{6,120})$/i)
  if (prefix || suffix) {
    const join = lower(prefix ? prefix[2] : suffix![3])
    const cue = prefix ? prefix[1] : suffix![2]
    const detail = prefix ? prefix[3] : suffix![1]
    const condition = cue.slice(join.length + 1)
    // The first comma can be inside a list, and a trailing "when" can
    // qualify a noun phrase rather than the main predicate.
    const boundary = tokens.findIndex(t => prefix ? t.post.includes(',') : t.normal === join)
    if (boundary < 1) return
    const clause = prefix ? tokens.slice(boundary + 1) : tokens.slice(0, boundary)
    if (!clause.some(t => t.tags?.has('Verb') && !t.tags.has('Gerund')) ||
        (prefix && tokens[boundary].tags?.has('Adjective') && tokens[boundary - 1].tags?.has('Determiner'))) return
    if (!cleanClause(condition) || !cleanClause(detail) || !condition.includes(' ') || !detail.includes(' ') ||
        /, (?:so|and|in order to|or|but)\b/i.test(condition) ||
        (prefix && /, (?:or|and)\b|^[^,]{1,32}, [^,]+,/i.test(detail)) ||
        (suffix && (/,/.test(condition) || /\b(?:long|well|shortly|immediately|just|even|directly|sometime|right)$/i.test(detail))) ||
        (suffix && /\b(?:is|are|was|were) (?:an?|the)\b|\b(?:know[n]?|determine|find out|only|even|except|than|not|decide|check|ask|see|whether)\b/i.test(detail)) ||
        /^(?:you (?:may|might) (?:think|want|expect)|your (?:code|example) above)\b/i.test(detail) ||
        /\b(?:it|its|they|them|their|those|there|we|our|he|she)\b/i.test(condition) ||
        /^(?:all else|using |used as |you(?:[’']ve| have)? (?:heard|understand|learn|read|see|look|know|remember|think|want|prefer|like|feel|notice|consider|imagine|have seen)\b)/i.test(condition) ||
        /^(?:and|or|but|only|even)\b|\b(?:only|even|except|not)$/i.test(detail) ||
        /\b(?:if|when|unless|because|whether|rather than|instead of)\b/i.test(condition + ' ' + detail)) return
    if (join === 'because') return link('reason', detail, cue, 199)
    const kind = join === 'before' || join === 'after' ? 'sequence' : 'condition'
    return link(kind, cue, detail, 196 + (/\d|[A-Z]{2,}/.test(detail) ? 8 : 0))
  }
  const setting = full.match(/^(?:With|Under|Using) ([\w.-]+(?:=[\w.-]+)?), (.{12,150})$/)
  if (setting && /[-.=A-Z\d]/.test(setting[1])) return link('setting', setting[1], setting[2], 197)
  if (dependent.test(full)) return
  const how = full.match(/^(.{8,120}?) ((because of|so that|in order to|by) .{8,135})$/i)
  if (how && cleanClause(how[1]) && !/[,;]|\b(?:if|when|unless|whether|rather than|instead of|not)\b/i.test(how[1])) {
    const join = lower(how[3])
    if (join === 'by' && !/^by \w+ing\b/i.test(how[2])) return
    return link(join === 'by' ? 'method' : join === 'because of' ? 'reason' : 'purpose', how[1], how[2], 193)
  }

  const index = tokens.findIndex(t => t.tags?.has('Verb') && !t.tags.has('Gerund'))
  if (index < 1 || index > 7 || !tokens.slice(0, index).some(t => t.tags?.has('Noun'))) return
  const subject = spelling(tokens.slice(0, index))
  const verb = tokens[index]
  if (!full.startsWith(subject + ' ' + verb.text + ' ') || !/^[a-z]+$/.test(verb.text) ||
      !/^[\p{L}\d][\p{L}\d’' .-]{1,64}[\p{L}\d]$/u.test(subject) ||
      /^(?:in|on|at|from|to|during|before|after|with|without|your|you|all|most|other|some|any|many|each|every|another|a few)\b|\b(?:who|which|and|or|but|as|by|for|while|since|also|often|typically|usually)\b/i.test(subject)) return
  const rest = full.slice(subject.length + verb.text.length + 2)
  if (!cleanClause(rest) || /\b(?:if|when|whereas|unless|because|rather than|instead of|this|these|those|it|them|their|they|we|us|our)\b|,\s+(?:and|but|so|or)\b/i.test(rest) ||
      /^(?:not|never|also|only|usually|then|still|often|always)\b/i.test(rest)) return
  const term = subject.replace(/^(?:an?|the) /i, '')
  if (/^(?:time|problems?|ways?|things?|parts?|results?|examples?|authors?|figures?|questions?|answers?|articles?|tables?|studies|study|paper|text|approach|methods?|issues?|argument|first argument|case|process|number|data)$/i.test(term)) return
  if (/^(?:is|are|means|denotes)$/.test(verb.text) && /^(?:a|an|the)\s/i.test(rest) && rest.length >= 16 &&
      !/^(?:the same|a way to|the following|a good|an average of|a total of|a distance of|a few)\b/i.test(rest) &&
      !lower(rest).includes(lower(term))) return link('definition', term, rest, 179)
  const root = verb.root || verb.normal
  const purpose = rest.match(/^(.{3,65}?) (to ([a-z]{3,}) .{5,110})$/)
  if (purpose && /^(?:use|apply|store|save|send|install|add|run|create|keep|write|set|call|employ)$/.test(root) &&
      !/[,;]|\b(?:and|or|from|to|for)\b/.test(purpose[1]) &&
      tokens.some(t => t.text === purpose[3] && t.tags?.has('Verb')))
    return link('purpose', subject + ' ' + verb.text + ' ' + purpose[1], purpose[2], 194)
  if (/^(?:is|are)$/.test(verb.text) && /^(?:produced|generated|stored|measured|used|found|defined|classified|described|known|determined|created) (?:in|as|by|from|for|at|on) .{8,110}$/i.test(rest))
    return link('action', subject, verb.text + ' ' + rest, 172)
  if (!/^(?:accept|add|allow|apply|avoid|block|call|carry|cause|change|check|combine|compare|contain|control|convert|copy|create|define|delete|describe|detect|determine|discard|display|enable|encode|exclude|expect|explain|filter|generate|give|handle|have|hold|identify|include|increase|indicate|keep|limit|link|load|measure|move|offer|perform|permit|prevent|produce|protect|provide|read|receive|record|reduce|release|remove|replace|represent|request|require|return|save|select|send|separate|set|show|specify|split|start|stop|store|support|track|trigger|update|use|validate|verify|write)$/.test(root)) return
  if (root === 'have' && (!/^(?:has|have)$/.test(verb.text) || verb.tags?.has('Auxiliary') ||
      /^(?:to|been|had|just|already|always|not|recently|never|\w+ed)\b/i.test(rest))) return
  if (rest.length < 9 || /^(?:by|and|or|but|in|of|on|at|from|with|for|among|between|within|since|during|before|after)\b/i.test(rest) ||
      lower(rest).includes(lower(term))) return
  return link('action', subject, verb.text + ' ' + rest, 171)
}

export function analyze(lines: Span[], document: Term[][]) {
  const bySentence = new Map(document.map(terms => [spelling(terms), terms]))
  return lines.flatMap(line => {
    const terms = bySentence.get(line.sentence)
    const link = terms && relation(line, terms)
    return link ? [link] : []
  })
}

// Each prompt names a literal anchor from a single sentence. Ask for that
// author's wording so that a true statement elsewhere is never a second key.
const questions: Record<Kind, [string, string]> = {
  condition: ['Which outcome appears in the same sentence as “…”?', 'Which condition does the passage give for the outcome “…”?'],
  sequence: ['Which event appears in the same sentence as “…”?', 'Which timing phrase does the passage pair with “…”?'],
  reason: ['Which reason does the passage give for the statement “…”?', 'Which statement does the passage explain with the words “…”?'],
  purpose: ['Which purpose completes the statement “…”?', 'Which action does the passage pair with the goal “…”?'],
  method: ['Which method completes the statement “…”?', 'Which statement does the passage complete with “…”?'],
  setting: ['Which rule does the passage give for “…”?', 'Which setting does the passage pair with the rule “…”?'],
  definition: ['Which description of “…” appears in the passage?', 'Which term does the passage use for “…”?'],
  action: ['Which phrase follows “…” in the passage?', 'Which subject does the passage describe with the words “…”?'],
}

function promptFor(fact: Link, reverse: boolean) {
  const anchor = reverse ? fact.detail : fact.cue
  if (!reverse && (fact.kind === 'condition' || fact.kind === 'sequence') &&
      fact.line.sentence.startsWith(anchor + ','))
    return 'Which ' + (fact.kind === 'condition' ? 'outcome' : 'event') +
      ' completes the sentence beginning “' + anchor + '”?'
  return questions[fact.kind][reverse ? 1 : 0].replace('…', () => anchor)
}

export function pairedQuestions(facts: Link[], proof: Evidence): Detail[] {
  const groups = new Map<Kind, Link[]>()
  for (const fact of facts) {
    const group = groups.get(fact.kind) ?? []
    group.push(fact)
    groups.set(fact.kind, group)
  }
  const result: Detail[] = []
  for (const group of groups.values()) {
    const words = new Map(group.map(f => [f, keywords(f.line.sentence)]))
    for (const [i, fact] of group.entries()) {
      const pool = group.slice(Math.max(0, i - 32), i + 33)
        .filter(other => other !== fact && other.form === fact.form && proof.distinct(other.cue, fact.cue) &&
          proof.distinct(other.detail, fact.detail))
        .map(other => ({ other, rank: similarity(words.get(fact)!, words.get(other)!) * 80 -
          Math.min(20, Math.abs(fact.line.block - other.line.block)) }))
        .sort((a, b) => b.rank - a.rank)
      function ask(reverse: boolean): Exercise | undefined {
        const side = reverse ? 'cue' : 'detail'
        const answer = fact[side]
        const anchor = reverse ? fact.detail : fact.cue
        if (!proof.supports(fact.line.sentence, anchor, answer)) return
        const prompt = promptFor(fact, reverse)
        const options: string[] = []
        for (const { other } of pool) {
          const choice = other[side]
          if ((fact.kind === 'action' && /^[a-z]+s /.test(fact.detail) !== /^[a-z]+s /.test(other.detail)) ||
              !proof.alternative(fact.line.sentence, answer, choice, options) ||
              mentions(lower(other.line.sentence), lower(answer)) ||
              choice.length > answer.length * 2.2 + 8 || answer.length > choice.length * 2.2 + 8) continue
          options.push(choice)
          if (options.length === 2) break
        }
        if (options.length) return proof.verified(fact.line.sentence, exercise(prompt, answer, options, fact.line.sentence))
      }
      const forward = ask(false)
      const reverse = ask(true)
      const main = ['setting', 'definition', 'action'].includes(fact.kind) ? reverse || forward : forward || reverse
      if (main) result.push({ line: fact.line, kind: fact.kind, main,
        followUp: main === forward ? reverse : forward,
        score: fact.score + (forward && reverse ? 9 : 0) + (main.choices.length === 3 ? 5 : 0) })
    }
  }
  return result
}
