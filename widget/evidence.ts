import stem from 'wink-porter2-stemmer'
import { STOPWORDS } from 'yake-ts/stopwords/en'
import { normalize, type Exercise } from './model'

// Automatic questions ask for the wording in the reading. Ignore typography,
// capitalization and articles when deciding whether two choices are distinct.
function wording(value: string) {
  return normalize(value.normalize('NFKC').toLowerCase().replace(/[’‘]/g, "'").replace(/[‐‑‒–—]/g, '-'))
}

function tokens(value: string) {
  return wording(value).replace(/^(?:an?|the) /, '').match(/[\p{L}\p{N}]+/gu) || []
}

function initials(parts: string[]) {
  return parts.filter(word => !/^(?:of|for|in|and|to|the)$/.test(word)).map(w => w[0]).join('')
}

// Two otherwise identical conditions can deliberately state opposite sides
// of the same bound. Keep the comparison intact, including its unit.
function oppositeBounds(a: string, b: string) {
  if (!/\b(?:less|more) than\b/i.test(a)) return false
  const first = wording(a)
  const other = first.replace(/\b(less|more) than (?=\S)/, (_, direction) =>
    direction === 'less' ? 'more than ' : 'less than ')
  return other !== first && other === wording(b)
}

// A short identifier is not an occurrence inside a longer identifier.
// Unspaced scripts still use literal substring matching.
export function mentions(text: string, term: string) {
  if (!term) return false
  if (/[\p{Script=Han}\p{Script=Katakana}\p{Script=Hiragana}]/u.test(term)) return text.includes(term)
  const letter = /[\p{L}\p{N}_]/u
  for (let i = text.indexOf(term); i >= 0; i = text.indexOf(term, i + 1)) {
    if (!letter.test(text.charAt(i - 1)) && !letter.test(text.charAt(i + term.length))) return true
  }
  return false
}

// Never offer an abbreviation, inflection, or a near-duplicate of another
// choice. The cache belongs to one reading, including its follow-ups.
export function evidence(reading: string) {
  const full = wording(reading)
  // A later sentence can name the same thing using a pronoun. Keep the
  // paragraph around naming expressions, even outside the chosen passages.
  const naming = /\b(?:called|named|nicknamed|dubbed|aka|known as|or simply|another name for|also (?:called|referred to as)|short for|stands for|abbreviated|synonym for|in other words)\b|i\.e\./i
  const definitions = reading.split('\n')
    .flatMap(p => naming.test(p) ? [p] : p.split(/(?<=[.!?])\s+/u).filter(s => /\b(?:means|also (?:a|an|the)|typically|is|are)\b|[()—]/i.test(s)))
    .map(wording)
  const contexts = new Map<string, string[]>()
  const keys = new Map<string, { words: string[]; root: string; content: Set<string>; acronym: string }>()
  const unique = new Map<string, boolean>()
  function key(text: string) {
    const known = keys.get(text)
    if (known) return known
    const words = tokens(text)
    const roots = words.map(w => /^[a-z]{4,}$/.test(w) ? stem(w) : w)
    const content = new Set(roots.filter((_, index) => !STOPWORDS.has(words[index])))
    const result = { words, root: roots.join(' '), content, acronym: words.length > 1 ? initials(words) : '' }
    keys.set(text, result)
    return result
  }

  function distinct(a: string, b: string) {
    if (oppositeBounds(a, b)) return true
    const left = key(a), right = key(b)
    if (!left.root || !right.root || left.root.replaceAll(' ', '') === right.root.replaceAll(' ', '')) return false
    if ((' ' + left.root + ' ').includes(' ' + right.root + ' ') ||
        (' ' + right.root + ' ').includes(' ' + left.root + ' ')) return false
    if (left.acronym === right.words[0] && right.words.length === 1 ||
        right.acronym === left.words[0] && left.words.length === 1) return false
    const words = new Set(left.root.split(' '))
    const other = new Set(right.root.split(' '))
    const overlap = [...other].filter(word => words.has(word)).length
    return overlap < Math.min(words.size, other.size) && overlap / Math.max(words.size, other.size) < 0.85
  }

  // A unique anchor identifies one sentence even when the same subject is
  // discussed elsewhere. An unselected passage can veto a question, never
  // supply an answer. Shorter prompts that need guesswork are discarded.
  function uniqueInReading(phrase: string) {
    const value = wording(phrase)
    if (!unique.has(value)) {
      const first = full.indexOf(value)
      unique.set(value, first !== -1 && full.indexOf(value, first + 1) === -1)
    }
    return unique.get(value)!
  }

  function supports(sentence: string, cue: string, answer: string) {
    const line = wording(sentence)
    return line.includes(wording(cue)) && mentions(line, wording(answer)) &&
      !mentions(wording(cue), wording(answer)) && uniqueInReading(cue)
  }

  function separate(a: string, b: string) {
    if (oppositeBounds(a, b)) return true
    if (!distinct(a, b)) return false
    // Word order, function words and inflections can mask a restatement.
    const left = key(a).content, right = key(b).content
    const common = [...left].filter(word => right.has(word)).length
    const shorter = Math.min(left.size, right.size)
    if (common && (common === shorter || (common >= 3 && common / shorter >= 0.6))) return false
    // If the author has introduced two terms together in a definition or
    // aside, avoid asking the learner to choose between possible aliases.
    if (a.length > 54 || b.length > 54) return true
    const term = wording(a)
    if (!contexts.has(term)) contexts.set(term, definitions.filter(s => mentions(s, term)))
    const choice = wording(b)
    return !contexts.get(term)!.some(s => {
      if (!mentions(s, choice)) return false
      const left = s.indexOf(term)
      const right = s.indexOf(choice)
      const between = left < right ? s.slice(left + term.length, right) : s.slice(right + choice.length, left)
      return naming.test(between) || /\btypically\b|[()—]/i.test(between) ||
        /^\s*(?:means|is|are) (?:an? |the )?\s*$/.test(between)
    })
  }
  function alternative(sentence: string, answer: string, choice: string, others: string[]) {
    if (mentions(wording(sentence), wording(choice)) || !separate(answer, choice)) return false
    if (mentions(key(sentence).root, key(choice).root)) return false
    return others.every(other => separate(other, choice))
  }

  function completes(left: string, choice: string, right: string) {
    return full.includes(wording(left + choice + right))
  }
  // Run after shuffling, for both the initial question and its retry. Only
  // the keyed option may occur in the cited sentence. Blanks must also have
  // exactly one reconstruction anywhere in the complete reading.
  function verified(sentence: string, item: Exercise, blank?: { left: string; right: string }) {
    const line = wording(sentence)
    if (!item.choices.every((choice, i) => {
      const expected = i === item.answer
      return mentions(line, wording(choice)) === expected &&
        (!blank || completes(blank.left, choice, blank.right) === expected)
    })) return
    return item
  }
  return { uniqueInReading, supports, alternative, completes, distinct, verified }
}

export type Evidence = ReturnType<typeof evidence>

// Reject fragments that depend on a missing example, an earlier sentence, an
// unmatched quotation mark, a broken PDF glyph or a dangling conjunction.
export function clearPhrase(value: string) {
  return !/[\u0000-\u0008\u000b-\u001f\uFFFD\uE000-\uF8FF]|…|\.{3}|[{}<>“”"]|^[,;:–—-]|[,;:–—-]$/u.test(value) &&
    !/^\s*$|(?:\b[a-z] ){3,}|(?:\b[\p{L}]+)\s+[,.!?]|[|¦]|\b(?:such (?:a|an)|one such|in turn|this way|his|her|hers|him|their own)\b|, (?:it|they) (?:is|are|can|will)\b/iu.test(value) &&
    !/^(?:it|its|this|that|these|those|they|he|she|them|we|i|here|there|then|another|such|so|hence|therefore|thus|however|for (?:example|instance)|as (?:shown|a result)|in (?:this|that)|instead|the (?:former|latter))\b/i.test(value) &&
    !/\b(?:this|these|those|(?:above|below)(?! \d)|the (?:same|following|preceding)|that (?:one|step|example|method|process|case|question|figure|result)|doing that|as shown|if possible|(?:fig(?:ure)?|table|section|chapter|appendix|listing)\.? (?:[a-z]|\d+|[ivx]+))\b/i.test(value) &&
    !/\b(?:if|when|and|or|but|for|than|of|a|an|the|to|from|on|by|in|with|as|that|either|unless|because|it|them|etc|only|very|just|also|most|usually|deciding)$/i.test(value) &&
    !/[[\]()]/.test(value.replace(/\([^()]*\)|\[[^[\]]*\]/g, ''))
}
