// Turns the support assistant's reply into plain data that React renders as elements. The
// reply is never treated as HTML, and an address becomes a link only if the server found it
// in the product's guide. Pure functions, tested in scripts/support.test.mjs.

const INLINE = /\[\[[^\]\n]+\]\]|\*\*[^*\n]+\*\*|`[^`\n]+`|https?:\/\/[^\s<>()[\]"'`*]+/g

/** Inline tokens of one line: text, bold, code, a guide citation or a link. */
export function parseInline(text, { links = {}, urls = [] } = {}) {
  const tokens = []
  const addText = (value) => {
    if (!value) return
    const last = tokens.at(-1)
    if (last?.type === 'text') last.text += value
    else tokens.push({ type: 'text', text: value })
  }
  let at = 0
  for (const match of text.matchAll(INLINE)) {
    const [raw] = match
    addText(text.slice(at, match.index))
    at = match.index + raw.length
    if (raw.startsWith('[[')) {
      const link = links[raw.slice(2, -2)]
      if (link) tokens.push({ type: 'guide', title: link.title, url: link.url })
    } else if (raw.startsWith('**')) {
      tokens.push({ type: 'bold', text: raw.slice(2, -2).replace(/`/g, '') })
    } else if (raw.startsWith('`')) {
      tokens.push({ type: 'code', text: raw.slice(1, -1) })
    } else {
      const url = raw.replace(/[.,;:!?]+$/, '')
      if (urls.includes(url)) tokens.push({ type: 'link', url })
      else addText(url)
      addText(raw.slice(url.length))
    }
  }
  addText(text.slice(at))
  return tokens
}

/** Paragraphs and lists. A list item may hold a bulleted list of its own. */
export function parseAnswer(text, known) {
  const blocks = []
  let list = null
  let gap = false
  const inline = (value) => parseInline(value, known)

  for (const line of text.replace(/\r/g, '').split('\n')) {
    if (!line.trim()) {
      gap = true
      continue
    }
    const item = /^(\s*)(?:(\d+)[.)]|[-*•])\s+(.*)$/.exec(line)
    if (item) {
      const [, indent, number, content] = item
      const type = number ? 'ol' : 'ul'
      if (indent.length >= 2 && list && type === 'ul') {
        list.items.at(-1).items.push(inline(content))
      } else {
        if (!list || list.type !== type) {
          list = { type, start: number ? Number(number) : 1, items: [] }
          blocks.push(list)
        }
        list.items.push({ lines: [inline(content)], items: [] })
      }
    } else if (list && /^\s{2,}/.test(line)) {
      list.items.at(-1).lines.push(inline(line.trim()))
    } else {
      list = null
      const heading = /^#{1,6}\s+(.*)$/.exec(line)
      const last = blocks.at(-1)
      if (heading) blocks.push({ type: 'p', lines: [[{ type: 'bold', text: heading[1].replace(/\*\*/g, '') }]] })
      else if (last?.type === 'p' && !gap) last.lines.push(inline(line.trim()))
      else blocks.push({ type: 'p', lines: [inline(line.trim())] })
    }
    gap = false
  }
  return blocks
}

/** The reply as someone would read it in an email: citations and marks removed. */
export const plainAnswer = (text) =>
  text
    .replace(/\s*\[\[[^\]\n]+\]\]/g, '')
    .replace(/\*\*([^*\n]+)\*\*/g, '$1')
    .trim()
