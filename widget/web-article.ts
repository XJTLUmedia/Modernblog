import ipaddr from 'ipaddr.js'
import { byteLimit, checkAccess, htmlReading, ImportError, textReading, type Reading } from './import-article'

type Status = (text: string) => void
type ResponseText = { body: string; mime: string }
const pageOnly = 'Open the article in your browser and use the extension if you can read it.'
const unsupported = 'Enter a public HTTPS article URL without a username, password or custom port.'
const lobsterStory = /^\/s\/([a-z0-9]{6})\/[a-z0-9]{1,28}(?:_[a-z0-9]{1,28}){1,18}\/?$/
const reserved = /(?:^|\.)(?:localhost|local|localdomain|lan|internal|intranet|home|arpa|invalid|onion|test|example|alt|corp|private|nip\.io|sslip\.io|localtest\.me|lvh\.me|r\.jina\.ai)$/i

export function articleURL(raw: string) {
  let url: URL
  const input = raw.trim()
  try { url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(input) ? input : 'https://' + input) }
  catch { throw new ImportError(unsupported) }
  const name = url.hostname.replace(/\.$/, '')
  if (url.protocol !== 'https:' || url.port || url.username || url.password || url.href.length > 2048 ||
    !name.includes('.') || !/^[a-z0-9.-]+$/.test(name) || name.includes('..') ||
    ipaddr.isValid(name) || reserved.test(name)) throw new ImportError(unsupported)
  url.hostname = name
  url.hash = ''
  return url
}

export function canShare(url: URL) {
  if (url.search) return false
  if (url.hostname === 'lobste.rs' && lobsterStory.test(url.pathname)) return true
  let path: string
  try { path = decodeURIComponent(url.pathname) } catch { return false }
  return !/[?#%=\\@]|(?:^|\/)(?:sign-?in|log-?in|auth|oauth|account|admin|private|reset|invite|token|checkout|settings)(?:\/|$)|[a-z0-9_]{36,}/i.test(path)
}

async function request(url: string, signal: AbortSignal, ms = 9000): Promise<ResponseText> {
  const controller = new AbortController()
  const stop = () => controller.abort()
  if (signal.aborted) throw new DOMException('Cancelled', 'AbortError')
  signal.addEventListener('abort', stop, { once: true })
  const timer = setTimeout(stop, ms)
  let complete = false
  try {
    const response = await fetch(url, {
      credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store',
      redirect: 'error', mode: 'cors', signal: controller.signal,
    })
    if (!response.ok || !response.body) {
      if ([401, 403, 407, 429, 451].includes(response.status))
        throw new ImportError('The site restricted this request. ' + pageOnly)
      throw new ImportError('The site returned HTTP ' + response.status + '. Check the article address or try later.')
    }
    const mime = response.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase() || ''
    if (!/^(?:text\/(?:plain|html|markdown|x-markdown)|application\/(?:xhtml\+xml|json))$/.test(mime))
      throw new ImportError('Choose an HTML, Markdown or plain text article.')
    const tooLarge = 'This page exceeds 2 MiB. Open it and use the extension to read the visible text.'
    if (Number(response.headers.get('Content-Length')) > byteLimit) throw new ImportError(tooLarge)
    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    let bytes = 0
    let body = ''
    for (;;) {
      const part = await reader.read()
      if (part.done) break
      bytes += part.value.byteLength
      if (bytes > byteLimit) throw new ImportError(tooLarge)
      body += decoder.decode(part.value, { stream: true })
    }
    complete = true
    return { body: body + decoder.decode(), mime }
  } catch (err) {
    if (signal.aborted || err instanceof ImportError) throw err
    throw new ImportError(controller.signal.aborted ? 'The site took too long to respond.' :
      'Your browser could not read this page directly. The site may restrict cross-site requests.', true)
  } finally {
    if (!complete) stop()
    clearTimeout(timer)
    signal.removeEventListener('abort', stop)
  }
}

async function repositoryFile(repo: string, path: string, ref: string, signal: AbortSignal) {
  try {
    const file = await request('https://raw.githubusercontent.com/' + repo + '/' + ref + '/' + path, signal, 6000)
    if (file.mime === 'text/plain' || file.mime.includes('markdown')) return file.body
  } catch (error) {
    if (signal.aborted) throw error
  }
  if (repo === 'mdn/content' && ref === 'main' && path.startsWith('files/en-us/')) {
    const mirrored = await request('https://cdn.jsdelivr.net/gh/mdn/content@main/' + path, signal)
    if (mirrored.body.startsWith('---')) return mirrored.body
    throw new ImportError('MDN source is temporarily unavailable.')
  }
  if (ref !== 'HEAD' && !/^[0-9a-f]{7,40}$/i.test(ref)) {
    try {
      const branch = await request('https://raw.githubusercontent.com/' + repo + '/refs/heads/' + ref + '/' + path, signal, 5000)
      if (branch.mime === 'text/plain' || branch.mime.includes('markdown')) return branch.body
    } catch (error) {
      if (signal.aborted) throw error
    }
  }
  const suffix = '?ref=' + encodeURIComponent(ref)
  const blob = await request('https://api.github.com/repos/' + repo + '/contents/' + path + suffix, signal)
  const data = JSON.parse(blob.body)
  if (data.encoding !== 'base64' || typeof data.content !== 'string') throw new ImportError('No readable file in this repository.')
  return new TextDecoder().decode(Uint8Array.from(atob(data.content), s => s.charCodeAt(0)))
}

// These providers publish the same documents via browser-readable interfaces.
// Derive resources from validated identifiers. Never forward arbitrary queries.
async function official(url: URL, signal: AbortSignal, status: Status): Promise<Reading | undefined> {
  const { hostname, pathname } = url
  const item = url.search.match(/^\?id=(\d{1,12})$/)?.[1]
  if (hostname === 'news.ycombinator.com' && pathname === '/item' && item) {
    status('Reading the original post through the Hacker News API…')
    const { body } = await request('https://hacker-news.firebaseio.com/v0/item/' + item + '.json', signal)
    const post = JSON.parse(body)
    if (String(post?.id) !== item || post.deleted || post.dead || !['story', 'comment', 'poll', 'job'].includes(post.type) ||
      typeof post.text !== 'string' || !post.text.trim())
      throw new ImportError('This Hacker News item has no public post text. Open the linked article and quiz that page.')
    return htmlReading('<article><p>' + post.text + '</p></article>', hostname, 'Hacker News API',
      typeof post.title === 'string' ? post.title : 'Hacker News comment')
  }
  if (url.search) return
  const statusPath = pathname.match(/^\/(?:@|%40)([\w.-]+(?:@[\w.-]+)?)\/(\d{1,23})\/?$/i)
  if (hostname === 'mastodon.social' && statusPath) {
    status('Reading the public post through Mastodon.social…')
    const { body } = await request('https://mastodon.social/api/v1/statuses/' + statusPath[2], signal)
    const post = JSON.parse(body)
    if (post?.id !== statusPath[2] || post.visibility !== 'public' || post.sensitive || post.spoiler_text ||
      post.account?.acct?.toLowerCase() !== statusPath[1].toLowerCase() || typeof post.content !== 'string')
      throw new ImportError('Open this post to review its visibility and content warning. ' + pageOnly)
    return htmlReading(post.content, hostname, 'Mastodon.social API', 'Post by @' + post.account.acct)
  }
  const blue = pathname.match(/^\/profile\/([a-z0-9.-]{1,253}|did:plc:[a-z2-7]{24})\/post\/([a-z0-9]{13})\/?$/i)
  if (hostname === 'bsky.app' && blue) {
    status('Reading the public post through Bluesky…')
    const base = 'https://public.api.bsky.app/xrpc/'
    let did = blue[1]
    if (!did.startsWith('did:')) {
      const lookup = await request(base + 'com.atproto.identity.resolveHandle?handle=' + encodeURIComponent(did), signal)
      did = JSON.parse(lookup.body).did
    }
    if (typeof did !== 'string' || !/^did:(?:plc:[a-z2-7]{24}|web:[a-z0-9.-]+)$/i.test(did))
      throw new ImportError('Bluesky could not identify the author. ' + pageOnly)
    const uri = 'at://' + did + '/app.bsky.feed.post/' + blue[2]
    const { body } = await request(base + 'app.bsky.feed.getPostThread?uri=' + encodeURIComponent(uri) + '&depth=0&parentHeight=0', signal)
    const post = JSON.parse(body).thread?.post
    if (post?.uri !== uri || post.author?.did !== did || typeof post.record?.text !== 'string' ||
      post.labels?.length || post.author.labels?.some((label: { val: string }) => label.val === '!no-unauthenticated'))
      throw new ImportError('Open this post in Bluesky to check its visibility. ' + pageOnly)
    return textReading(post.record.text, 'Post by @' + post.author.handle, 'Bluesky API', true)
  }
  const wiki = hostname.match(/^[a-z-]{2,16}(?:\.m)?\.(wikipedia|wikibooks|wikivoyage|wikisource)\.org$/)
  if (wiki && pathname.startsWith('/wiki/')) {
    const page = decodeURIComponent(pathname.slice(6))
    if (!page || page.includes(':')) return
    const project = wiki[1].charAt(0).toUpperCase() + wiki[1].slice(1)
    status('Reading the article through ' + project + '’s API…')
    const endpoint = 'https://' + hostname.replace('.m.', '.') + '/w/api.php?action=parse&format=json&prop=text&page=' +
      encodeURIComponent(page) + '&origin=*&formatversion=2'
    const { body } = await request(endpoint, signal)
    const article = JSON.parse(body).parse
    if (typeof article?.text === 'string' && typeof article.title === 'string')
      return htmlReading(article.text, page, project + ' API', article.title)
  }
  const mdn = pathname.match(/^\/en-US\/docs\/([a-z0-9_/-]+)\/?$/i)
  if (hostname === 'developer.mozilla.org' && mdn) {
    status('Reading MDN’s published article source on GitHub…')
    const slug = mdn[1].replace(/\/$/, '').toLowerCase()
    const raw = await repositoryFile('mdn/content', 'files/en-us/' + slug + '/index.md', 'main', signal)
    const title = raw.match(/^title:\s*(.+)$/m)?.[1]?.replace(/^["']|["']$/g, '')
    const clean = raw.replace(/\{\{[^{}\n]*\}\}/g, (macro) => {
      const name = macro.match(/\(["']([^"']+)["']/)?.[1]
      return name || ''
    })
    return textReading(clean, title || 'MDN Web Docs', 'MDN source on GitHub')
  }
  // The official blog publishes one Markdown document per public post.
  // Leave community and author-specific paths to their own page.
  const blog = pathname.match(/^\/blog\/([a-z0-9][a-z0-9_-]{0,127})\/?$/i)
  if (hostname === 'huggingface.co' && blog) {
    status('Reading the published Hugging Face article on GitHub…')
    const raw = await repositoryFile('huggingface/blog', blog[1] + '.md', 'main', signal)
    const title = raw.match(/^title:\s*(.+)$/m)?.[1]?.replace(/^["']|["']$/g, '')
    if (title && raw.startsWith('---')) return textReading(raw, title, 'Hugging Face blog on GitHub')
  }
  const repository = pathname.match(/^\/([\w.-]+\/[\w.-]+)\/?$/)
  if (hostname === 'github.com' && repository) {
    status('Reading the public README on GitHub…')
    const raw = await repositoryFile(repository[1], 'README.md', 'HEAD', signal)
    return textReading(raw, repository[1], 'GitHub README')
  }
  const dev = pathname.match(/^\/([\w-]+)\/([\w-]+)\/?$/)
  if (hostname === 'dev.to' && dev && !['api', 'tags', 'search', 't', 'settings', 'dashboard'].includes(dev[1])) {
    status('Reading the article through the DEV API…')
    const { body } = await request('https://dev.to/api/articles/' + dev[1] + '/' + dev[2], signal)
    const post = JSON.parse(body)
    if (typeof post.body_html === 'string' && typeof post.title === 'string' &&
      post.url === url.href.replace(/\/$/, '')) return htmlReading(post.body_html, dev[2], 'DEV API', post.title)
  }
  const wp = pathname.match(/^\/(?:\d{4}\/\d{2}\/\d{2}\/)?([\w-]+)\/?$/)
  if (hostname.endsWith('.wordpress.com') && wp) {
    status('Reading the public post through the WordPress.com API…')
    const { body } = await request('https://public-api.wordpress.com/rest/v1.1/sites/' + hostname + '/posts/slug:' + wp[1], signal)
    const post = JSON.parse(body)
    if (typeof post.content === 'string' && typeof post.title === 'string' && typeof post.URL === 'string' &&
      post.URL.replace(/\/$/, '') === url.href.replace(/\/$/, '') && !post.password && !post.is_private)
      return htmlReading(post.content, wp[1], 'WordPress.com API', post.title)
  }
  if (hostname === 'stackoverflow.com') {
    const question = pathname.match(/^\/(?:questions|q)\/(\d+)(?:\/[^/]+(?:\/(\d+))?)?\/?$/)
    const answer = pathname.match(/^\/a\/(\d+)(?:\/\d+)?\/?$/)?.[1] || question?.[2]
    if (question || answer) {
      status('Reading the ' + (answer ? 'linked' : 'highest-voted') + ' answer through the Stack Exchange API…')
      const route = answer
        ? 'answers/' + answer + '?site=stackoverflow&filter=withbody'
        : 'questions/' + question![1] + '/answers?order=desc&sort=votes&site=stackoverflow&filter=withbody&pagesize=1'
      const { body } = await request('https://api.stackexchange.com/2.3/' + route, signal)
      const item = JSON.parse(body).items?.[0]
      if (Number.isSafeInteger(item?.answer_id) && typeof item.body === 'string' &&
        (!question || String(item.question_id) === question[1]) && (!answer || String(item.answer_id) === answer)) {
        const by = item.owner?.display_name ? ' by ' + item.owner.display_name : ''
        const title = (answer ? 'Linked answer' : 'Highest-voted answer') + by
        const credit = ['Stack Exchange API', item.content_license].filter(Boolean).join(' · ')
        return { ...htmlReading(item.body, hostname, credit, title), answerId: item.answer_id }
      }
    }
  }
  const github = pathname.match(/^\/([\w.-]+\/[\w.-]+)\/blob\/([\w.-]+)\/([\w./-]+\.(?:md|markdown|txt))$/i)
  if (hostname === 'github.com' && github) {
    status('Reading the published file from GitHub…')
    const raw = await repositoryFile(github[1], github[3], github[2], signal)
    return textReading(raw, github[3].split('/').pop()!, 'GitHub source', /\.txt$/i.test(pathname))
  }
}

async function reader(url: URL, signal: AbortSignal, status: Status) {
  if (!canShare(url)) throw new ImportError('Only share a public article link without query parameters or private tokens.')
  status('Reading the public article with Jina Reader…')
  let body: string
  try {
    const response = await request('https://r.jina.ai/' + url.href, signal, 23000)
    body = response.body
  } catch (err) {
    if (signal.aborted) throw err
    throw new ImportError('Jina Reader could not retrieve this page. ' + pageOnly)
  }
  const marker = /^Markdown Content:\s*$/m.exec(body)
  const header = marker ? body.slice(0, marker.index) : ''
  if (!marker || !/^URL Source: https:\/\//m.test(header) || /^Warning:.*(?:error|blocked|captcha|robots|denied|forbidden|not found)/im.test(header))
    throw new ImportError('Jina Reader could not retrieve a public article here. ' + pageOnly)
  const title = header.match(/^Title:\s*(.+)$/m)?.[1] || url.hostname
  const content = body.slice(marker.index + marker[0].length)
  checkAccess(title, content)
  if (url.hostname === 'lobste.rs') {
    const id = url.pathname.match(lobsterStory)?.[1]
    const lines = content.split('\n')
    const author = lines.findIndex(line => /^authored by/i.test(line) && line.includes('#comments-' + id + ')'))
    const replies = lines.findIndex((line, index) => index > author &&
      /^\s*\d+\.\s+/.test(line) && line.includes('https://lobste.rs/login'))
    if (!id || author < 0 || replies < 0)
      throw new ImportError('Unable to separate the original story from its replies. ' + pageOnly)
    return textReading(lines.slice(author + 1, replies).join('\n'), title, 'Jina Reader')
  }
  return textReading(content, title, 'Jina Reader')
}

export async function webReading(url: URL, signal: AbortSignal, status: Status, mode: 'local' | 'optional' | 'reader') {
  if (mode === 'reader') return reader(url, signal, status)
  try {
    const result = await official(url, signal, status)
    if (result) return result
  } catch (err) {
    if (signal.aborted) throw err
    // A thread page can contain dozens of unrelated replies. Do not replace a
    // missing or protected post with whichever reply is longest.
    if (['news.ycombinator.com', 'bsky.app', 'mastodon.social'].includes(url.hostname)) {
      throw new ImportError(err instanceof ImportError && !err.retryReader ? err.message :
        'Unable to retrieve this public post. ' + pageOnly)
    }
  }
  status('Reading ' + url.hostname + ' directly…')
  try {
    const { body, mime } = await request(url.href, signal)
    if (mime === 'application/json') throw new ImportError('Choose an article page. Open saved JSON drafts with Open file.')
    if (mime === 'text/html' || mime === 'application/xhtml+xml') return htmlReading(body, url.hostname, 'Direct import')
    return textReading(body, url.hostname, 'Direct import', mime === 'text/plain' && !/\.md$/i.test(url.pathname))
  } catch (err) {
    if (signal.aborted || !(err instanceof ImportError) || !err.retryReader) throw err
    if (!canShare(url)) throw new ImportError(err.message + ' For reader import, use a public link without parameters or private tokens.')
    if (mode !== 'optional') throw err
    return reader(url, signal, status)
  }
}
