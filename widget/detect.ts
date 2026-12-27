import { Readability } from '@mozilla/readability'
import { normalize } from './model'
import { exclude, readPassages, type Passage } from './passages'

export type Article = { root: HTMLElement; blocks: Passage[] }
const story = '.available-content .body.markup,article .body.markup,[data-testid="storyContent"],.postArticle-content,.standalone-post-body__blocks,.prp-pages-output'
const primary =
  'article,[itemprop="articleBody"],.post-content,.entry-content,.article-body,.markdown-body,.theme-doc-markdown'
const container = 'main,[role="main"],#content,.content'

export function articleHeading(article: Article) {
  const title = article.root.closest('article')?.querySelector('h1') ||
    article.root.querySelector('h1') || document.querySelector('main h1, #topic-title h1')
  return normalize(title?.innerText || document.title || 'Article').slice(0, 240)
}

// On a thread, only use the post the reader opened. A null result means
// to wait for it to render, never to substitute replies or suggested posts.
function postBody(): HTMLElement | null | undefined {
  const host = location.hostname
  const path = location.pathname.replace(/\/$/, '')
  const get = (selector: string) => document.querySelector<HTMLElement>(selector)
  if (host === 'www.nps.gov' && get('.ArticleTextGroup')) return get('#main')
  if (host.endsWith('.esa.int') && get('main .articles-modules')) return get('main')
  if (host === 'news.ycombinator.com' && path === '/item') return get('.fatitem .toptext')
  if (host === 'www.digitalocean.com' && path.startsWith('/community/tutorials/')) {
    const tutorial = get('[class*="TutorialContentStyles"] [class*="Markdownstyles"], [class*="TutorialContentStyles"], .tutorial-content')
    if (tutorial) return tutorial
  }
  if (host === 'lobste.rs' && path.startsWith('/s/')) return get('#story_text')
  if (host === 'stackoverflow.com' && path.startsWith('/questions/')) return get('#question .js-post-body, #question .s-prose')
  if (/(^|\.)reddit\.com$/.test(host) && path.includes('/comments/')) {
    const id = path.match(/\/comments\/([a-z0-9]+)/i)?.[1]
    if (!id) return null
    return get(`shreddit-post[id="t3_${id}"] [slot="text-body"], shreddit-post[post-id="t3_${id}"] [slot="text-body"], #thing_t3_${id} .usertext-body .md, [data-test-id="post-content"] [data-click-id="text"]`)
  }
  if (path.startsWith('/t/') && (get('meta[name="generator"][content^="Discourse"]') || get('#topic-title, .topic-post'))) {
    return get('#post_1 .cooked, #post_1 [itemprop="articleBody"], .topic-body [itemprop="articleBody"]')
  }
  if (host === 'bsky.app' && path.includes('/post/')) {
    const posts = document.querySelectorAll<HTMLElement>('[data-testid^="postThreadItem-by-"]')
    for (const post of posts) {
      if (Array.from(post.querySelectorAll('a')).some(a =>
        a.pathname.startsWith(path + '/') && /\/(reposted-by|liked-by|quotes|edit-history)$/.test(a.pathname))) return post
    }
    return null
  }
  if (/^\/(?:@|%40)[^/]+\/\d+$/i.test(path) && (host === 'mastodon.social' || get('#mastodon'))) {
    const focus = get('article[class*="variantPage"], article[class*="variantDetailed"], .detailed-status') ||
      Array.from(document.querySelectorAll('article')).find(post => Array.from(post.querySelectorAll('a'))
        .some(a => a.pathname.replace('/%40', '/@') === path.replace('/%40', '/@'))) || null
    return focus?.querySelector<HTMLElement>('[class*="status_content__text"], .status__content') || focus
  }
}

export function accessNotice() {
  const title = document.title.trim()
  const first = document.querySelector('h1')?.innerText || document.body?.innerText?.slice(0, 120) || ''
  if (/^(?:just a moment[.!…]*|one moment,? please[.!…]*|pardon our interruption|sorry, you have been blocked|attention required!?\s*\|\s*cloudflare|access denied|security verification|verify you are human)(?:$|[ |·-])/i.test(title) ||
    /prove your humanity|captcha verification|you.ve been blocked by network security/i.test(title + ' ' + first)) {
    return 'The site is asking for verification. Open the article in your browser and complete any sign-in or verification there. Click ModernBlog again after a page reload.'
  }
  return ''
}

// Readability can change its input DOM. Build a detached, text-only copy with no URL,
// media, script, form values or custom elements and keep the original nodes for navigation.
function inferBody(blocks: Passage[]) {
  const doc = document.implementation.createHTMLDocument('Article')
  const groups = new Map<Element, HTMLElement>()
  for (const [i, block] of blocks.entries()) {
    const parent = block.node.parentElement!
    let group = groups.get(parent)
    if (!group) {
      group = doc.createElement('div')
      groups.set(parent, group)
      doc.body.append(group)
    }
    const p = doc.createElement('p')
    p.dataset.passage = String(i)
    p.textContent = block.text
    group.append(p)
  }
  const parsed = new Readability<Element>(doc, {
    serializer: (node) => node as Element,
    charThreshold: 140,
    disableJSONLD: true,
    maxElemsToParse: 1500,
  }).parse()
  const keep = new Set(
    Array.from(parsed?.content?.querySelectorAll<HTMLElement>('[data-passage]') || [], (n) =>
      Number(n.dataset.passage),
    ),
  )
  const kept = blocks.filter((_, i) => keep.has(i))
  if (kept.length < 2) return null
  let root = kept[0].node.parentElement
  while (root && !kept.every((b) => root!.contains(b.node))) root = root.parentElement
  return root ? { root, blocks: kept } : null
}

export function detectArticle(selector?: string, interactive = false): Article | null {
  if (!document.body) return null
  if (selector) {
    let root: HTMLElement | null
    try {
      root = document.querySelector<HTMLElement>(selector)
    } catch {
      throw new Error('The article selector is invalid.')
    }
    if (!root || root.closest(exclude)) return null
    const blocks = readPassages(root)
    return blocks.length ? { root, blocks } : null
  }
  if (accessNotice()) return null
  const post = postBody()
  if (post !== undefined) {
    if (!post || post.closest(exclude)) return null
    const blocks = readPassages(post)
    return blocks.length ? { root: post, blocks } : null
  }
  const nodes = readPassages(document.body)
  if (!nodes.length) return null
  const page = { root: document.body, blocks: nodes }
  for (const selector of [story, primary, container]) {
    const groups = new Map<HTMLElement, Passage[]>()
    for (const block of nodes) {
      const match = block.node.closest<HTMLElement>(selector)
      if (!match) continue
      // Publishers can mark each section as articleBody or storyContent.
      // Group them back into the enclosing article before comparing stories.
      const root = match.closest('article') || match
      const group = groups.get(root) || []
      group.push(block)
      groups.set(root, group)
    }
    const ranked = Array.from(groups, ([root, blocks]) => ({
      root,
      blocks,
      size: blocks.reduce((n, b) => n + b.text.length, 0),
    }))
      .filter((x) => x.size >= 100)
      .sort((a, b) => b.size - a.size)
    if (!ranked.length) continue
    // A feed of similar-sized stories is not a single article.
    if (ranked.length > 1 && ranked[1].size > ranked[0].size * 0.55)
      return interactive ? page : null
    const root = ranked[0].root
    for (const block of nodes) if (!root.contains(block.node)) block.outside = true
    return { root, blocks: nodes }
  }
  // An explicit reader request can also be a plain page with no semantic
  // landmarks. Use Readability for placement on unmarked publisher pages.
  if (interactive || nodes.length === 1 || nodes.length > 700) return page
  const inferred = inferBody(nodes)
  if (inferred && nodes.every(b => inferred.root.contains(b.node))) return { root: inferred.root, blocks: nodes }
  return page
}
