// Turns GitHub release notes into something the Changelog page can render.
//
// Release notes are untrusted text, so this never produces HTML. It returns plain
// data (blocks and inline tokens) that React renders as elements. The notes are
// written for GitHub's own page, so they mix markdown with a little HTML (centred
// blocks, invisible anchors, <img> screenshots, &nbsp;). This understands that
// subset, drops the layout-only parts, and leaves everything else as inert text.
// Only http(s) links are ever turned into links, and an image is shown only when it
// comes from our own releases repository. Pure functions so they can be unit tested
// (scripts/changelog.test.mjs).

import { RELEASES_PAGE_URL, versionFromTag } from './versionService.js'

const RELEASES_REPO_PREFIX = 'https://github.com/Aquaman-TSH/aquasentinel-releases/'
// Screenshots in the notes live in the releases repository's own files.
const IMAGE_HOST = 'raw.githubusercontent.com'
const IMAGE_PATH_PREFIX = '/Aquaman-TSH/aquasentinel-releases/'

// HTML that is only layout. Its tags are dropped and the text inside is kept.
// Anything not listed (for example <script>) stays visible as inert text.
const LAYOUT_TAGS =
  'a|b|blockquote|br|center|code|details|div|em|font|h[1-6]|hr|i|kbd|li|ol|p|picture|pre|small|source|span|strong|sub|summary|sup|table|tbody|td|th|thead|tr|u|ul'

const NAMED_ENTITIES = {
  nbsp: '\u00a0', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", middot: '\u00b7',
  hellip: '\u2026', mdash: '\u2014', ndash: '\u2013', rarr: '\u2192', larr: '\u2190',
  bull: '\u2022', copy: '\u00a9', reg: '\u00ae', trade: '\u2122',
}

/** Decode the few HTML entities release notes use. Anything else is left as written. */
export function decodeEntities(text) {
  return String(text).replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, name) => {
    if (name[0] === '#') {
      const code = name[1].toLowerCase() === 'x' ? Number.parseInt(name.slice(2), 16) : Number.parseInt(name.slice(1), 10)
      const valid = Number.isInteger(code) && code >= 32 && code <= 0x10ffff && !(code >= 0xd800 && code <= 0xdfff)
      return valid ? String.fromCodePoint(code) : whole
    }
    return NAMED_ENTITIES[name.toLowerCase()] ?? whole
  })
}

// The address in (...) of a markdown link or image. It may hold balanced parentheses, as in
// badge/channel-beta%20(pre--release)-d29922.
const ADDRESS = '(?:[^\\s()]|\\([^\\s()]*\\))+'
const LINKED_IMAGE = new RegExp(`^\\[!\\[([^\\]]*)\\]\\((${ADDRESS})\\)\\]\\((${ADDRESS})\\)$`)

// Order matters: at the same position the first alternative that matches wins.
const INLINE = new RegExp(
  [
    '`[^`\\n]+`', // `code`
    `\\[!\\[[^\\]\\n]*\\]\\(${ADDRESS}\\)\\]\\(${ADDRESS}\\)`, // [![badge](image)](link)
    '\\*\\*[^*\\n]+\\*\\*', // **bold** (may hold a link or code)
    `!\\[[^\\]\\n]*\\]\\(${ADDRESS}\\)`, // ![alt](image)
    `\\[[^\\]\\n]+\\]\\(${ADDRESS}\\)`, // [text](link)
    '\\*[^*\\s](?:[^*\\n]*[^*\\s])?\\*(?!\\*)', // *italic*
    '<img\\b[^>]*>', // <img src="..." alt="..." width="...">
    `</?(?:${LAYOUT_TAGS})\\b[^>]*>`, // layout-only tags
    'https?:\\/\\/[^\\s<>()[\\]]+', // a bare https:// URL
  ].join('|'),
  'gi',
)

/** A link target we are willing to follow: http(s) only. Returns '' for anything else. */
function safeHref(href) {
  const value = String(href).trim()
  if (!/^https?:\/\//i.test(value)) return ''
  try {
    new URL(value)
    return value
  } catch {
    return ''
  }
}

/** An image we are willing to show: https, from our own releases repository. Returns '' otherwise. */
export function safeImageSrc(src) {
  try {
    const url = new URL(String(src).trim())
    const ours = url.protocol === 'https:' && url.hostname === IMAGE_HOST && !url.port && !url.username && !url.password
    return ours && url.pathname.startsWith(IMAGE_PATH_PREFIX) ? url.href : ''
  } catch {
    return ''
  }
}

function parseAttributes(tag) {
  const attributes = {}
  for (const match of tag.matchAll(/([a-zA-Z_:][-\w:.]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/g)) {
    attributes[match[1].toLowerCase()] = match[2] ?? match[3] ?? match[4] ?? ''
  }
  return attributes
}

const dimension = (value) => {
  const number = Number.parseInt(value, 10)
  return Number.isFinite(number) && number > 0 && number <= 4000 ? number : undefined
}

function imageToken(src, alt, width, height) {
  const safe = safeImageSrc(src)
  if (!safe) return null // badges, icons from other sites and anything unknown are dropped
  const token = { type: 'image', src: safe, alt: decodeEntities(alt ?? '') }
  if (dimension(width)) token.width = dimension(width)
  if (dimension(height)) token.height = dimension(height)
  return token
}

// "Return to top" links only work on GitHub's own page, so they are dropped here.
const isBackToTop = (text) => /^\s*[\u2191^]|\b(back|return)\s+to\s+(the\s+)?top\b/i.test(text)

function tokensFor(part) {
  if (part.startsWith('`')) return [{ type: 'code', text: part.slice(1, -1) }]

  if (part.startsWith('[![')) {
    const match = part.match(LINKED_IMAGE)
    const image = match && imageToken(match[2], match[1])
    if (!image) return []
    const href = safeHref(match[3])
    return [href ? { ...image, href } : image]
  }

  if (part.startsWith('**')) {
    const inner = parseInline(part.slice(2, -2))
    if (inner.length === 0) return []
    if (inner.length === 1 && inner[0].type === 'text') return [{ type: 'bold', text: inner[0].text }]
    return [{ type: 'bold', children: inner }]
  }

  if (part.startsWith('![')) {
    const split = part.indexOf('](')
    const image = imageToken(part.slice(split + 2, -1), part.slice(2, split))
    return image ? [image] : []
  }

  if (part.startsWith('[')) {
    const split = part.indexOf('](')
    const text = decodeEntities(part.slice(1, split))
    const href = safeHref(part.slice(split + 2, -1))
    if (href) return [{ type: 'link', text, href }]
    // An in-page jump or any other kind of link: keep the words, lose the link.
    return part.slice(split + 2, -1).trim().startsWith('#') && isBackToTop(text) ? [] : [{ type: 'text', text }]
  }

  if (part.startsWith('*')) return [{ type: 'em', text: part.slice(1, -1) }]

  if (/^<img\b/i.test(part)) {
    const attributes = parseAttributes(part)
    const image = imageToken(attributes.src, attributes.alt, attributes.width, attributes.height)
    return image ? [image] : []
  }

  if (part.startsWith('<')) return /^<br\b/i.test(part) ? [{ type: 'text', text: ' ' }] : []

  // A bare URL. Keep sentence punctuation out of it.
  const url = part.replace(/[.,;:!?]+$/, '')
  const tokens = [{ type: 'link', text: url, href: url }]
  if (url.length < part.length) tokens.push({ type: 'text', text: part.slice(url.length) })
  return tokens
}

export function parseInline(text) {
  const tokens = []
  const source = String(text)
  let last = 0
  for (const match of source.matchAll(INLINE)) {
    if (match.index > last) tokens.push({ type: 'text', text: source.slice(last, match.index) })
    tokens.push(...tokensFor(match[0]))
    last = match.index + match[0].length
  }
  if (last < source.length) tokens.push({ type: 'text', text: source.slice(last) })

  // Decode entities in plain text, then join neighbouring text left by dropped tags.
  const merged = []
  for (const token of tokens) {
    const next = token.type === 'text' ? { ...token, text: decodeEntities(token.text) } : token
    const previous = merged.at(-1)
    if (next.type === 'text' && previous?.type === 'text') previous.text += next.text
    else merged.push(next)
  }
  return merged
}

// parseInline for a whole block: the spaces left at its edges by dropped tags are trimmed.
function parseBlockInline(text) {
  const tokens = parseInline(text)
  if (tokens[0]?.type === 'text') tokens[0] = { ...tokens[0], text: tokens[0].text.trimStart() }
  const last = tokens.length - 1
  if (last >= 0 && tokens[last].type === 'text') tokens[last] = { ...tokens[last], text: tokens[last].text.trimEnd() }
  return tokens.filter((token) => token.type !== 'text' || token.text !== '')
}

const isBlank = (tokens) => tokens.every((token) => token.type === 'text' && !token.text.replace(/[\s\u00a0]/g, ''))

/**
 * Parse release-note markdown into blocks:
 *   { type: 'heading', level, inline } | { type: 'paragraph', inline }
 *   { type: 'list', ordered, items: [inline] } | { type: 'code', text }
 *   { type: 'table', header: [inline] | null, rows: [[inline]] }
 * Blocks that are empty once layout-only HTML is dropped (a lone <div align="center">
 * or an invisible <a id="top"></a>) are skipped. Anything it does not understand is
 * kept as readable text.
 */
export function parseReleaseNotes(markdown) {
  const lines = String(markdown ?? '')
    .replace(/\r\n?/g, '\n')
    .replace(/<!--[\s\S]*?-->/g, '')
    .split('\n')

  const blocks = []
  let paragraph = []
  let list = null
  let code = null
  let table = null

  const flushParagraph = () => {
    if (paragraph.length) {
      const inline = parseBlockInline(paragraph.join(' '))
      if (!isBlank(inline)) blocks.push({ type: 'paragraph', inline })
    }
    paragraph = []
  }
  const flushList = () => {
    if (list && list.items.length) blocks.push(list)
    list = null
  }
  const flushTable = () => {
    if (!table) return
    const cellsOf = (line) =>
      line.trim().replace(/^\|/, '').replace(/\|$/, '').split(/\\\||\|/).map((cell) => cell.trim())
    const isSeparator = (cells) => cells.length > 0 && cells.every((cell) => /^:?-{3,}:?$/.test(cell))
    const rows = table.map(cellsOf)
    table = null
    const hasHeader = rows.length > 1 && isSeparator(rows[1])
    const header = hasHeader && rows[0].some(Boolean) ? rows[0].map(parseBlockInline) : null
    const body = rows.slice(hasHeader ? 2 : 0).filter((cells) => !isSeparator(cells)).map((cells) => cells.map(parseBlockInline))
    if (header || body.length) blocks.push({ type: 'table', header, rows: body })
  }

  for (const line of lines) {
    if (table && !/^\s*\|.*\|\s*$/.test(line)) flushTable()

    if (code) {
      if (/^\s*```/.test(line)) {
        blocks.push({ type: 'code', text: code.join('\n') })
        code = null
      } else {
        code.push(line)
      }
      continue
    }
    if (/^\s*```/.test(line)) {
      flushParagraph()
      flushList()
      code = []
      continue
    }

    if (/^\s*\|.*\|\s*$/.test(line)) {
      flushParagraph()
      flushList()
      table = [...(table ?? []), line]
      continue
    }

    const heading = line.match(/^(#{1,6})\s+(.*?)(?:\s+#+)?\s*$/)
    if (heading) {
      flushParagraph()
      flushList()
      const inline = parseBlockInline(heading[2])
      if (!isBlank(inline)) blocks.push({ type: 'heading', level: heading[1].length, inline })
      continue
    }

    const item = line.match(/^\s*(?:([-*+])|(\d+)[.)])\s+(.*)$/)
    if (item) {
      flushParagraph()
      const ordered = Boolean(item[2])
      if (!list || list.ordered !== ordered) {
        flushList()
        list = { type: 'list', ordered, items: [] }
      }
      const inline = parseBlockInline(item[3])
      if (!isBlank(inline)) list.items.push(inline)
      continue
    }

    if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(line)) {
      flushParagraph()
      flushList()
      continue
    }

    if (line.trim() === '') {
      flushParagraph()
      flushList()
      continue
    }

    flushList()
    paragraph.push(line.trim())
  }

  if (code) blocks.push({ type: 'code', text: code.join('\n') }) // unterminated fence
  flushTable()
  flushParagraph()
  flushList()
  return blocks
}

/** The fields the Changelog page needs from a GitHub release. */
export function summarizeRelease(release) {
  const version = versionFromTag(release?.tag_name)
  const htmlUrl = typeof release?.html_url === 'string' ? release.html_url : ''
  return {
    id: release?.id ?? release?.tag_name ?? '',
    version,
    title: release?.name || (version ? `Aquatic Sentinel ${version}` : release?.tag_name ?? 'Release'),
    date: release?.published_at ?? '',
    prerelease: Boolean(release?.prerelease),
    // Only ever link into our own releases repository.
    url: htmlUrl.startsWith(RELEASES_REPO_PREFIX) ? htmlUrl : RELEASES_PAGE_URL,
    blocks: parseReleaseNotes(release?.body),
  }
}
