// Helpers for blog post content. Pure functions (no JSX, no browser APIs) so Node tests can use them.
//
// A post's `content` is markdown-ish text. A line of the form  !widget[name]  on its own marks a spot
// where BlogPost renders an interactive component (the quiz, a chart, ...) instead of text.

const WIDGET_LINE = /^!widget\[([a-z0-9-]+)\]$/

// Splits content into [{ type: 'markdown', text } | { type: 'widget', name }] in document order.
export function splitWidgets(content) {
  const segments = []
  let buffer = []

  const flush = () => {
    const text = buffer.join('\n')
    if (text.trim()) segments.push({ type: 'markdown', text })
    buffer = []
  }

  for (const line of String(content ?? '').split('\n')) {
    const match = line.trim().match(WIDGET_LINE)
    if (match) {
      flush()
      segments.push({ type: 'widget', name: match[1] })
    } else {
      buffer.push(line)
    }
  }
  flush()
  return segments
}

// Widget names used in a piece of content, in order.
export function widgetNamesIn(content) {
  return splitWidgets(content)
    .filter((segment) => segment.type === 'widget')
    .map((segment) => segment.name)
}

// Heading text without inline markdown (links, bold, italics, code).
export function plainHeadingText(text) {
  return String(text)
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*_`]/g, '')
    .trim()
}

export function slugifyHeading(text) {
  return (
    plainHeadingText(text)
      .toLowerCase()
      .replace(/&/g, ' and ')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'section'
  )
}

// Returns a function that turns heading text into an id that is unique within one post.
export function createSlugger() {
  const seen = new Map()
  return (text) => {
    const base = slugifyHeading(text)
    const count = seen.get(base) ?? 0
    seen.set(base, count + 1)
    return count === 0 ? base : `${base}-${count + 1}`
  }
}

// The "## " headings of a post, with the same ids renderContent gives them.
export function extractHeadings(content) {
  const slug = createSlugger()
  const headings = []
  for (const line of String(content ?? '').split('\n')) {
    const trimmed = line.trim()
    if (trimmed.startsWith('## ')) {
      const text = plainHeadingText(trimmed.slice(3))
      headings.push({ id: slug(trimmed.slice(3)), text })
    }
  }
  return headings
}
