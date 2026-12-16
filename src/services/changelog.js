// Turns GitHub release notes into something the Changelog page can render.
//
// Release notes are untrusted text, so this never produces HTML. It returns plain
// data (blocks and inline tokens) that React renders as elements, and only http(s)
// links are ever turned into links. Pure functions so they can be unit tested
// (scripts/changelog.test.mjs).

import { RELEASES_PAGE_URL, versionFromTag } from './versionService.js'

const RELEASES_REPO_PREFIX = 'https://github.com/Aquaman-TSH/aquasentinel-releases/'

// **bold**, `code`, [text](https://link) or a bare https:// URL
const INLINE = /(\*\*[^*\n]+\*\*|`[^`\n]+`|\[[^\]\n]+\]\(https?:\/\/[^\s)]+\)|https?:\/\/[^\s<>()[\]]+)/g

export function parseInline(text) {
  const tokens = []
  let last = 0
  const source = String(text).replace(/!\[/g, '[') // show an image as a link to it
  for (const match of source.matchAll(INLINE)) {
    if (match.index > last) tokens.push({ type: 'text', text: source.slice(last, match.index) })
    const part = match[0]
    if (part.startsWith('**')) {
      tokens.push({ type: 'bold', text: part.slice(2, -2) })
    } else if (part.startsWith('`')) {
      tokens.push({ type: 'code', text: part.slice(1, -1) })
    } else if (part.startsWith('[')) {
      const split = part.indexOf('](')
      tokens.push({ type: 'link', text: part.slice(1, split), href: part.slice(split + 2, -1) })
    } else {
      // Keep sentence punctuation out of a bare URL.
      const url = part.replace(/[.,;:!?]+$/, '')
      tokens.push({ type: 'link', text: url, href: url })
      if (url.length < part.length) tokens.push({ type: 'text', text: part.slice(url.length) })
    }
    last = match.index + part.length
  }
  if (last < source.length) tokens.push({ type: 'text', text: source.slice(last) })
  return tokens
}

/**
 * Parse release-note markdown into blocks:
 *   { type: 'heading', level, inline } | { type: 'paragraph', inline }
 *   { type: 'list', ordered, items: [inline] } | { type: 'code', text }
 * Anything it does not understand (tables, raw HTML) is kept as readable text.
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

  const flushParagraph = () => {
    if (paragraph.length) blocks.push({ type: 'paragraph', inline: parseInline(paragraph.join(' ')) })
    paragraph = []
  }
  const flushList = () => {
    if (list) blocks.push(list)
    list = null
  }

  for (const line of lines) {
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

    const heading = line.match(/^(#{1,6})\s+(.*?)(?:\s+#+)?\s*$/)
    if (heading) {
      flushParagraph()
      flushList()
      blocks.push({ type: 'heading', level: heading[1].length, inline: parseInline(heading[2]) })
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
      list.items.push(parseInline(item[3]))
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
