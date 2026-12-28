import type { Term } from 'compromise/misc'
import jaccard from 'wink-distance/src/set-jaccard.js'
import { STOPWORDS } from 'yake-ts/stopwords/en'
import { label } from './identity'
import type { Exercise } from './model'

export type Span = { sentence: string; block: number; context: string }
type Kind = 'condition' | 'sequence' | 'reason' | 'purpose' | 'method' | 'setting' | 'definition' | 'action'
type Link = {
  line: Span
  kind: Kind
  cue: string
  detail: string
  ask: string
  reverse: string
  explanation: string
  score: number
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
const mid = (s: string) => s.replace(/^(?:An?|The|You|It|They|If|When|After|Before|Once|Because|By|To|With)\b/, lower)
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
  return text.length >= 6 && text.length <= 155 && !dependent.test(text) &&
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
  const name = mid(subject)
  const change = up ? 'increase' : 'decrease'
  const result = number(to) + '%'
  const explanation = 'Subtract the smaller rate from the larger one. ' + number(Math.max(from, to)) + ' − ' +
    number(Math.min(from, to)) + ' = ' + number(delta) + '. This is a change in percentage points.'
  const wrong = [...new Set([from, to, Math.round(delta / 2), delta * 2])]
    .filter(x => x > 0 && x !== delta && x <= 10000).slice(0, 2)
  if (!wrong.length) return
  return {
    line, kind: 'change', score: 225,
    main: exercise(sentenceCase(subject) + ' ' + lower(verb) + ' from ' + number(from) + '% to ' + result +
      '. How large was the ' + change + ' in percentage points?',
      points(delta), wrong.map(points), explanation),
    followUp: exercise('Starting at ' + number(from) + '%, which rate matches the reported ' + change +
      ' of ' + points(delta) + ' in ' + name + '?', result,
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
    main: exercise('If ' + n + '% of ' + lower(group) + ' ' + outcome +
      ', about how many out of 200 would that be?',
      String(2 * n), alternatives.map(String),
      'The reported share is ' + n + ' per 100. For 200, double that count to get ' + 2 * n + '.'),
    followUp: exercise('What share of ' + lower(group) + ' ' + outcome + '?',
      n + '%', [100 - n, Math.round(n / 2), Math.round((100 + n) / 2)].filter((x, i, a) => x !== n && x > 0 && x < 100 && a.indexOf(x) === i)
        .slice(0, 2).map(x => x + '%'), 'The reported share is about ' + n + ' per 100.'),
  }
}

// Reverse an explicitly reported factor (not a percentage or an absolute
// decrease). Keep the time unit from the source in every option.
function reductionQuestion(line: Span): Detail | undefined {
  const match = bare(line.sentence).match(
    /^([\p{L}][\p{L}\d -]{4,72}) (?:took|takes|required|requires) (?:about |approximately |roughly )?([1-9]\d{0,4}) (seconds|minutes|hours|days|weeks|months|years), (?:resulting in|representing|giving|yielding) (?:an? )?(?:([2-9]|[1-9]\d)[- ](?:fold|factor) reduction|reduction by a factor of ([2-9]|[1-9]\d))$/iu,
  )
  if (!match || !cleanClause(match[1]) || /\b(?:not|neither|never|but|or|if|only|before|after)\b/i.test(match[1])) return
  const [, task, raw, unit] = match
  const time = Number(raw), factor = Number(match[4] || match[5])
  const original = time * factor
  const duration = (n: number) => n + ' ' + (n === 1 ? unit.slice(0, -1) : unit)
  const options = [...new Set([time + factor, time, original - time, original * factor])]
    .filter(n => n !== original).slice(0, 2).map(duration)
  const explanation = 'The new duration is 1/' + factor + ' of the original. Multiply ' + duration(time) +
    ' by ' + factor + ' to get about ' + duration(original) + '.'
  return {
    line, kind: 'reduction', score: 215,
    main: exercise(task + ' took about ' + duration(time) + ' after a reduction by a factor of ' + factor +
      '. About how long did it take before?', duration(original), options, explanation),
    followUp: exercise(task + ' took about ' + duration(time) + ' instead of ' + duration(original) +
      '. About how much time was saved?', duration(original - time),
      [...new Set([original, time, original + time])].filter(n => n !== original - time).slice(0, 2).map(duration),
      'Subtract the new duration from the original. ' + original + ' − ' + time + ' = ' + duration(original - time) + '.'),
  }
}

// A direct comparison or threshold provides its own alternatives, even in a
// short selection with no other facts to pair it with.
export function ruleQuestion(line: Span): Detail | undefined {
  const timing = bare(line.sentence).match(
    /^Only (after|before) ([^,;:]{5,80}), ((?:[Tt]he |[Aa]n? )?[\p{L}-]+(?: [\p{L}-]+){0,4}) (can|may|must|will) ([a-z][^,;:]{5,120})$/u,
  )
  if (timing) {
    const [, relation, event, actor, verb, action] = timing
    if (cleanClause(event) && cleanClause(action) && !dependent.test(actor) &&
        !/\b(?:not|never|unless|cannot|before|after|until|if|when|or)\b/i.test(actor + ' ' + action + ' ' + event)) {
      const other = relation === 'after' ? 'before' : 'after'
      const task = verb + ' ' + mid(actor) + ' ' + action
      return {
        line, kind: 'sequence', score: 213,
        main: exercise('When ' + task + '?', 'Only ' + relation + ' ' + event,
          ['Only ' + other + ' ' + event, 'Either before or after ' + event], line.sentence),
        followUp: exercise(sentenceCase(task) + ' ' + other + ' ' + event + '?',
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
    const [, other, subject, verb, modifier, action] = contrast
    const term = (s: string) => lower(s).replace(/^(?:an?|the) /, '')
    const lifetime = ' for the life of that ' + term(subject)
    const rest = lower(action).endsWith(lifetime) ? action.slice(0, -lifetime.length) + ' throughout its lifetime' : action
    if (term(subject) === term(other) || dependent.test(subject) || dependent.test(other) ||
      [subject, other].some(t => lower(rest).includes(term(t)))) return
    const prompt = 'Which of the two ' + verb + ' ' + modifier + ' to ' + rest + '?'
    return { line, kind: 'contrast', score: 202,
      main: exercise(prompt, sentenceCase(subject), [sentenceCase(other)], line.sentence) }
  }
  // Nearby values are possible inputs to a stated bound, never quotations.
  const match = bare(line.sentence).match(
    /^(.{3,76}?) (is|are) ([a-z][a-z -]{1,28}?) (?:while|if|when|only if|only when|as long as) (?:its|their|the) ([a-z][a-z -]{0,28}?) (?:is|remains|stays) (under|below|less than|at most|no more than|over|above|more than|at least|no less than) ([1-9]\d{0,6}) (seconds|minutes|hours|days|weeks|months|years|bytes|kilobytes|megabytes|gigabytes|meters|kilometers|degrees|percent|pixels|points|milliseconds|requests|items)$/i,
  )
  if (!match) return
  const [, subject, , state, measure, comparison, raw, unit] = match
  if (!cleanClause(subject) || /[,;]|\b(?:and|or|but|unless|not|never)\b/i.test(subject + ' ' + state)) return
  const n = Number(raw)
  if (n < 4 || n > 999999) return
  const smaller = /^(?:under|below|less than|at most|no more than)$/i.test(comparison)
  const inclusive = /^(?:at |no )/i.test(comparison)
  const sign = smaller ? -1 : 1
  const value = (delta: number) => (n + sign * delta) + ' ' + unit
  const target = mid(subject) + ' to be ' + state
  const cutoff = value(0)
  const rule = 'The ' + measure + ' must be ' + comparison + ' ' + cutoff + '.'
  const yes = 'Yes, the limit includes ' + cutoff
  const no = 'No, the limit excludes ' + cutoff
  return {
    line, kind: 'limit', score: 230,
    main: exercise('Which ' + measure + ' meets the stated condition for ' + target + '?',
      value(inclusive ? 0 : 1), [value(inclusive ? -2 : 0), value(-1)], rule + ' ' +
        (inclusive ? 'The cutoff itself qualifies.' : 'The cutoff itself does not qualify.')),
    followUp: exercise('If the ' + measure + ' is exactly ' + cutoff + ', does ' + mid(subject) + ' meet the stated limit?',
      inclusive ? yes : no, [inclusive ? no : yes], rule),
  }
}

const spelling = (terms: Term[]) => terms.map(t => t.pre + t.text + t.post).join('').trim()

// Restrict inversion to a simple noun subject and a single tagged finite verb.
// A tag mismatch, subordinate clause or uncertain inflection leaves the
// relationship intact for a quotation-based prompt instead.
function invert(clause: string, tokens: Term[]) {
  const i = tokens.findIndex(t => t.tags?.has('Verb') && !t.tags.has('Gerund'))
  if (i < 1 || i > 10) return
  const verb = tokens[i]
  const subject = spelling(tokens.slice(0, i))
  if (!tokens.slice(0, i).some(t => t.tags?.has('Noun')) ||
    !clause.startsWith(subject + ' ' + verb.text + ' ') ||
    dependent.test(subject) || /^(?:in|on|at|from|to|during|before|after|with|without)\b|[,;:()!?]|\b(?:it|they|this|these|those|that|which|who|and|or|but|if|when|as|by|for|while|since)\b/i.test(subject)) return
  const rest = clause.slice(subject.length + verb.text.length + 2)
  if (!rest || !/^[a-z]+$/.test(verb.text) || /^(?:not|never|also|only|usually|then|still|often|always)\b/i.test(rest)) return
  const auxiliary = /^(?:can|will|may|must|should|could|would|is|are|was|were)$/.test(verb.text)
  const base = verb.root || verb.normal
  if (!auxiliary && (!/^[a-z]+$/.test(base) || /^(?:do|have|be|get|seem|say|make|want|need|try|look|like)$/.test(base) ||
    (verb.tags?.has('PastTense') && /\b(?:is|are|was|were|has|have|had|can|will|must|may)\b/i.test(rest)) ||
    (!verb.tags?.has('PresentTense') && !verb.tags?.has('PastTense')))) return
  const helper = auxiliary ? verb.text : verb.tags?.has('PastTense') ? 'did' : verb.root ? 'does' : 'do'
  const start = helper + ' ' + mid(subject)
  const question = start + ' ' + (auxiliary ? '' : base + ' ') + rest
  return { subject, verb: verb.text, base, auxiliary, start, question, rest }
}

function questionClause(clause: string, tokens: Term[]) {
  const start = tokens.findIndex((t, i) => t.text && clause.startsWith(t.text + ' ') && spelling(tokens.slice(i)).startsWith(clause))
  return start < 0 ? undefined : invert(clause, tokens.slice(start))
}

function relation(line: Span, tokens: Term[]): Link | undefined {
  const full = bare(line.sentence)
  if (full.length > 245 || /[;:{}<>]|\b(?:e\.g\.|i\.e\.|etc\.|fig\.)/i.test(full) || vague.test(full)) return
  const base = { line }
  const prefix = full.match(/^(If|When|Once|Whenever|After|Before|Because) (.{5,120}?), (.{6,155})$/i)
  const suffix = !prefix && full.match(/^([^,]{6,145}?) (because|if|when|once|whenever|after|before) (.{6,120})$/i)
  if (prefix || suffix) {
    const join = lower(prefix ? prefix[1] : suffix![2])
    const left = prefix ? prefix[2] : suffix![3]
    const right = (prefix ? prefix[3] : suffix![1]).replace(/^then /i, '')
    if (!cleanClause(left) || !cleanClause(right) || !left.includes(' ') || /^of\b/i.test(left) ||
      /^you(?:[’']ve| have)? (?:heard|understand|learn|read|see|look|know|remember|think|want|prefer|like|feel|notice|consider|imagine|have seen)\b/i.test(left) ||
      (suffix && /\b(?:is|are) (?:a|an|the)\b|\b(?:known|unknown|only|even|except|not|than)\b/i.test(right)) ||
      /[,]|^(?:a|an|the) (?:first|second|last) time\b/i.test(left) ||
      /^(?:and|or|but|only|even)\b|\b(?:only|even|except|as|and|or|but)$/i.test(right) ||
      /\b(?:if|when|unless|because|whether)\b/i.test(left + ' ' + right)) return
    const clause = questionClause(right, tokens)
    const inverted = clause?.question
    const cue = sentenceCase(join + ' ' + left)
    const detail = sentenceCase(right)
    if (join === 'because') {
      return { ...base, kind: 'reason', cue: detail, detail: cue,
        ask: inverted ? 'Why ' + inverted + '?' : 'What reason does the article give for this statement? “' + detail + '”',
        reverse: 'Which outcome does the article explain with this reason? “' + cue + '”',
        explanation: 'The reason given is that ' + left + '.', score: 199 }
    }
    const sequence = join === 'before' || join === 'after'
    const respond = clause?.rest.match(/^(reply|respond) with /)
    const ask = clause && respond && /^(?:can|will|may|should)$/.test(clause.verb)
      ? cue + ', how ' + clause.start + ' ' + respond[1] + '?'
      : sequence ? 'What happens ' + mid(cue) + '?' : cue + ', which outcome follows?'
    return { ...base, kind: sequence ? 'sequence' : 'condition', cue, detail, ask,
      reverse: inverted ? 'When ' + inverted + '?' : 'Which condition leads to this outcome? “' + detail + '”',
      explanation: line.sentence,
      score: 196 + (/\d|[A-Z]{2,}/.test(right) ? 8 : 0) }
  }
  const setting = full.match(/^(?:With|Under|Using) ([\w.-]+(?:=[\w.-]+)?), (.{12,150})$/)
  if (setting && cleanClause(setting[2]) && /[-.=A-Z\d]/.test(setting[1])) {
    const actor = setting[2].match(/^((?:the|a|an) [\w-]+(?: [\w-]+)?) (?:may|must|should|can|will)\b/i)
    return { ...base, kind: 'setting', cue: setting[1], detail: sentenceCase(setting[2]),
      ask: actor ? 'With ' + setting[1] + ', which rule applies to ' + actor[1] + '?' : 'What happens with ' + setting[1] + '?',
      reverse: sentenceCase(setting[2]) + '. Which setting applies?',
      explanation: line.sentence, score: 197 }
  }
  if (dependent.test(full)) return
  const how = full.match(/^(.{8,120}?) (because of|so that|in order to|by) (.{8,135})$/i)
  if (how && cleanClause(how[1]) && cleanClause(how[3])) {
    const verb = lower(how[2])
    const method = verb === 'by'
    if (method && !/^\w+ing\b/.test(how[3])) return
    const clause = invert(how[1], tokens)
    if (!clause || /[,;]|\b(?:if|when|unless|whether)\b/i.test(how[1])) return
    const detail = sentenceCase(verb + ' ' + how[3])
    return { ...base, kind: method ? 'method' : verb === 'because of' ? 'reason' : 'purpose', cue: how[1], detail,
      ask: (method ? 'How ' : 'Why ') + clause.question + '?',
      reverse: 'Which statement does this ' + (method ? 'method' : 'reason') + ' explain? “' + detail + '”',
      explanation: (method ? 'The method' : 'The reason') + ' is given in the phrase “' + mid(detail) + '”.', score: 193 }
  }
  const statement = invert(full, tokens)
  if (!statement) return
  const { subject, verb, base: root, auxiliary, start, rest } = statement
  if (subject.length > 65 || !cleanClause(rest) || /^(?:you|your|our|all|any|most|many|some|each|every|a few|other)\b/i.test(subject) ||
      /\b(?:this|that’s|that's|these|those|above|below|here|it|them|they|their|we|us|our)\b/i.test(rest) ||
      /\b(?:when|unless|if|while|since|because|whereas)\b/i.test(rest)) return
  if (/^(?:is|are|means|denotes)$/.test(verb) && /^(?:a|an|the)\s/i.test(rest) && rest.length >= 16 &&
      !/^(?:the same|a way to|the following|a good)\b/i.test(rest)) {
    const term = subject.replace(/^(?:an?|the) /i, '')
    if (/^(?:time|problems?|ways?|things?|parts?|results?|examples?|authors?|figures?|questions?|answers?|articles?|tables?|studies|study|paper|text|approach|methods?|issues?)$/i.test(term)) return
    if (lower(rest).includes(lower(term))) return
    return { ...base, kind: 'definition', cue: term, detail: sentenceCase(rest),
      ask: 'What ' + start + (auxiliary ? '' : ' ' + root) + '?',
      reverse: 'Which term describes ' + mid(rest) + '?',
      explanation: 'The passage defines “' + term + '” as ' + mid(rest) + '.', score: 167 }
  }
  // Focus on the goal, rather than the name of the tool used to achieve it.
  const purpose = rest.match(/^(.{3,65}?) to ([a-z]{3,} .{5,110})$/)
  if (purpose && /^(?:use|apply|store|save|send|install|add|provide|run|create|keep|write|set|call|employ)$/.test(root) &&
      !/[,;]|\b(?:and|or|from|to)\b/.test(purpose[1]) && tokens.some(t => t.text === purpose[2].split(' ')[0] && t.tags?.has('Verb'))) {
    const cue = subject + ' ' + verb + ' ' + purpose[1]
    return { ...base, kind: 'purpose', cue, detail: 'To ' + purpose[2],
      ask: 'Why ' + start + ' ' + root + ' ' + purpose[1] + '?',
      reverse: 'Which action does the article describe as a way to ' + purpose[2] + '?',
      explanation: 'The stated goal is to ' + purpose[2] + '.', score: 194 }
  }
  if (auxiliary || !/^(?:accept|add|allow|apply|avoid|block|call|carry|cause|change|check|combine|compare|contain|control|convert|copy|create|define|delete|describe|detect|determine|discard|display|enable|encode|exclude|expect|explain|filter|generate|give|handle|hold|identify|include|increase|indicate|keep|limit|link|load|measure|move|offer|perform|permit|prevent|produce|protect|provide|read|receive|record|reduce|release|remove|replace|represent|request|require|return|save|select|send|separate|set|show|specify|split|start|stop|store|support|track|trigger|update|use|validate|verify|write)$/.test(root)) return
  if (rest.length < 9 || /^(?:to|from|by|into|on|with|for|as|up|out|in|of|and|or|off|at|back|over|through|how|why|what)\b/i.test(rest) ||
    /\b(?:but|rather than|instead of)\b/i.test(rest) || lower(rest).includes(lower(subject))) return
  return { ...base, kind: 'action', cue: subject, detail: sentenceCase(rest),
    ask: 'What ' + start + ' ' + root + '?',
    reverse: 'What ' + verb + ' ' + rest + '?',
    explanation: line.sentence, score: 162 }
}

export function analyze(lines: Span[], document: Term[][]) {
  const bySentence = new Map(document.map(terms => [spelling(terms), terms]))
  return lines.flatMap(line => {
    const terms = bySentence.get(line.sentence)
    const link = terms && relation(line, terms)
    return link ? [link] : []
  })
}

// Distractors are the same side of a different relation. Never treat two
// answers to the same prompt as competing choices. Compare neighboring facts
// first and bound the pool even for very long documents.
export function pairedQuestions(facts: Link[]): Detail[] {
  const groups = new Map<Kind, Link[]>()
  const ambiguous = new Map<string, Set<string>>()
  for (const fact of facts) {
    const group = groups.get(fact.kind) ?? []
    group.push(fact)
    groups.set(fact.kind, group)
    for (const [prompt, answer] of [[fact.ask, fact.detail], [fact.reverse, fact.cue]]) {
      const answers = ambiguous.get(lower(prompt)) ?? new Set<string>()
      answers.add(lower(answer))
      ambiguous.set(lower(prompt), answers)
    }
  }
  const result: Detail[] = []
  for (const group of groups.values()) {
    const words = new Map(group.map(f => [f, keywords(f.line.sentence)]))
    for (const [i, fact] of group.entries()) {
      const pool = group.slice(Math.max(0, i - 32), i + 33)
        .filter(other => other !== fact && lower(other.ask) !== lower(fact.ask) && lower(other.reverse) !== lower(fact.reverse))
        .filter(other => {
          if (fact.kind !== 'condition' && fact.kind !== 'sequence') return true
          const cue = (s: string) => s.split(' ')[0]
          // A broad "when" and a specific "if" can both hold at once.
          return cue(fact.cue) === cue(other.cue) && similarity(words.get(fact)!, words.get(other)!) > 0
        })
        .map(other => ({ other, rank: similarity(words.get(fact)!, words.get(other)!) * 80 -
          Math.min(20, Math.abs(fact.line.block - other.line.block)) }))
        .sort((a, b) => b.rank - a.rank)
      function ask(reverse: boolean): Exercise | undefined {
        const prompt = reverse ? fact.reverse : fact.ask
        if (ambiguous.get(lower(prompt))!.size > 1) return
        const side = reverse ? 'cue' : 'detail'
        const answer = fact[side]
        const key = lower(answer)
        if (lower(prompt).includes(key) || (reverse && fact.kind === 'action' && !/^\S+s /.test(fact.reverse.slice(5)))) return
        const options: string[] = []
        for (const { other } of pool) {
          const choice = other[side]
          const value = lower(choice)
          if (key.includes(value) || value.includes(key) || lower(fact.line.sentence).includes(value) ||
              lower(prompt).includes(value) || lower(other.line.sentence).includes(key) ||
              choice.length > answer.length * 2.6 + 12 || answer.length > choice.length * 2.6 + 12 ||
              options.some(t => lower(t).includes(value) || value.includes(lower(t)))) continue
          options.push(choice)
          if (options.length === 2) break
        }
        if (!options.length) return
        return exercise(prompt, answer, options, fact.explanation)
      }
      const forward = ask(false)
      const reverse = ask(true)
      const main = fact.kind === 'setting' ? reverse || forward : forward || reverse
      if (main) result.push({ line: fact.line, kind: fact.kind, main,
        followUp: main === forward ? reverse : forward,
        score: fact.score + (forward && reverse ? 9 : 0) + (main.choices.length === 3 ? 5 : 0) })
    }
  }
  return result
}
