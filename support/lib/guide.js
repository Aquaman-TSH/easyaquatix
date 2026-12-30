// Turns a product's public manual (markdown files) into sections the support assistant can
// look up by id and link to. Pure functions: scripts/support-guide.mjs does the downloading,
// and the result is committed as support/products/<id>/guide.json.
//
// A section id is "<file>#<anchor>", the same anchor GitHub gives the heading, so every id
// is also a working link into the manual.

// A longer section is split again at its "###" headings, so one lookup stays small.
const SPLIT_ABOVE_CHARS = 6000

/** The anchor GitHub makes for a heading. */
export function githubAnchor(heading) {
  return heading
    .replace(/<[^>]*>/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\p{M}\s_-]/gu, '')
    .replace(/\s/g, '-')
}

const plain = (text) =>
  text
    .replace(/<[^>]*>/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*`]/g, '')
    .trim()

/** Every heading with its line number and anchor, skipping "#" lines inside code blocks. */
function findHeadings(lines) {
  const seen = new Map()
  const headings = []
  let fenced = false
  lines.forEach((line, index) => {
    if (/^\s*(```|~~~)/.test(line)) fenced = !fenced
    const match = !fenced && /^(#{1,4})\s+(.+?)\s*#*$/.exec(line)
    if (!match) return
    const base = githubAnchor(match[2])
    const repeat = seen.get(base) ?? 0
    seen.set(base, repeat + 1)
    headings.push({ index, level: match[1].length, title: plain(match[2]), anchor: repeat ? `${base}-${repeat}` : base })
  })
  return headings
}

/** Drops what only makes sense on the page: pictures, page navigation, rules and anchors. */
function cleanLines(lines) {
  return lines
    .filter((line) => !/^\s*(\*\*In this (chapter|guide):?\*\*|←|---\s*$|<a id=)/.test(line))
    .map((line) => line.replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/<\/?(?:p|img|a|br|div|span|sub|sup)\b[^>]*>/gi, ''))
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

/** Splits one manual file. `file` is its path in the repository, e.g. "manual/09-devices.md". */
export function splitFile(file, markdown, baseUrl) {
  const stem = file.replace(/^.*\//, '').replace(/\.md$/, '')
  const url = `${baseUrl}/${file}`
  const lines = markdown.replace(/\r\n/g, '\n').split('\n')
  const headings = findHeadings(lines)
  const title = headings.find((h) => h.level === 1)?.title ?? stem
  const textBetween = (from, to) => cleanLines(lines.slice(from, to))

  const top = headings.filter((h) => h.level === 2)
  const cuts = []
  const firstCut = top[0]?.index ?? lines.length
  cuts.push({ anchor: '', title, start: (headings.find((h) => h.level === 1)?.index ?? -1) + 1, end: firstCut })
  top.forEach((heading, i) => {
    const end = top[i + 1]?.index ?? lines.length
    const inner = headings.filter((h) => h.level === 3 && h.index > heading.index && h.index < end)
    const tooLong = lines.slice(heading.index, end).join('\n').length > SPLIT_ABOVE_CHARS
    if (!tooLong || inner.length < 2) {
      cuts.push({ anchor: heading.anchor, title: heading.title, start: heading.index + 1, end })
      return
    }
    cuts.push({ anchor: heading.anchor, title: heading.title, start: heading.index + 1, end: inner[0].index })
    inner.forEach((sub, j) => {
      cuts.push({
        anchor: sub.anchor,
        title: `${heading.title}: ${sub.title}`,
        start: sub.index + 1,
        end: inner[j + 1]?.index ?? end,
      })
    })
  })

  const anchors = new Map([['', stem]])
  const sections = []
  for (const cut of cuts) {
    const id = cut.anchor ? `${stem}#${cut.anchor}` : stem
    const text = textBetween(cut.start, cut.end)
    // Headings inside the section still answer to their own anchor.
    for (const h of headings) {
      if (h.index >= cut.start - 1 && h.index < cut.end) anchors.set(h.anchor, id)
    }
    if (!text) continue
    const topics = headings.filter((h) => h.level >= 3 && h.index >= cut.start && h.index < cut.end).map((h) => h.title)
    const questions = [...text.matchAll(/^\*\*(.+?[.?!])\*\*(?:\s|$)/gm)].map((m) => plain(m[1]))
    sections.push({ id, title: cut.title, url: cut.anchor ? `${url}#${cut.anchor}` : url, topics: [...topics, ...questions], text })
  }
  return { stem, title, url, anchors, sections }
}

/**
 * Builds the whole guide. Links between manual pages become "[[section id]]", the same form
 * the assistant uses to cite a section, so it can follow them.
 */
export function buildGuide({ version, baseUrl, files }) {
  const chapters = files.map(({ file, markdown }) => splitFile(file, markdown, baseUrl))
  const byStem = new Map(chapters.map((c) => [c.stem, c]))
  const known = new Set(chapters.flatMap((c) => c.sections.map((s) => s.id)))
  const broken = []

  for (const chapter of chapters) {
    for (const section of chapter.sections) {
      section.text = section.text.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (whole, label, target) => {
        if (/^https?:/i.test(target)) return label === target ? target : `${label} (${target})`
        const [path, anchor = ''] = target.split('#')
        const other = path ? byStem.get(path.replace(/^.*\//, '').replace(/\.md$/, '')) : chapter
        const id = other?.anchors.get(anchor)
        if (id && known.has(id)) return id === section.id ? label : `${label} [[${id}]]`
        if (other) broken.push(`${section.id} -> ${target}`)
        return label
      })
    }
  }
  return {
    guide: {
      version,
      chapters: chapters.map(({ stem, title, url, sections }) => ({ id: stem, title, url, sections })),
    },
    broken,
  }
}

/** Lookups the server needs, made once per guide. */
export function indexGuide(guide) {
  const sections = new Map()
  for (const chapter of guide.chapters) {
    for (const section of chapter.sections) sections.set(section.id, { ...section, chapter: chapter.title })
  }
  return sections
}

/** The table of contents the assistant always sees. */
export function guideOutline(guide) {
  return guide.chapters
    .map((chapter) => {
      const rows = chapter.sections.map((s) => {
        const topics = s.topics.length ? ` (${s.topics.join(' / ')})` : ''
        return `${s.id} | ${s.title}${topics}`
      })
      return `${chapter.title}\n${rows.join('\n')}`
    })
    .join('\n\n')
}
