import test from 'node:test'
import assert from 'node:assert/strict'
import { decodeEntities, parseInline, parseReleaseNotes, safeImageSrc, summarizeRelease } from '../src/services/changelog.js'
import { RELEASES_PAGE_URL } from '../src/services/versionService.js'
import { getFeaturedProducts, products } from '../src/data/products.js'

const types = (blocks) => blocks.map((block) => block.type)

test('parses a typical GitHub release body', () => {
  const body = [
    "## What's Changed",
    '* Fix **ammonia** alert not firing by @someone in https://github.com/Aquaman-TSH/aquasentinel-releases/pull/12',
    '* Add `Ctrl+L` shortcut',
    '',
    '### Known issues',
    '1. Wayland hides global hotkeys',
    '2. Android battery settings',
    '',
    '**Full Changelog**: https://github.com/Aquaman-TSH/aquasentinel-releases/compare/v1...v2',
  ].join('\n')
  const blocks = parseReleaseNotes(body)
  assert.deepEqual(types(blocks), ['heading', 'list', 'heading', 'list', 'paragraph'])
  assert.equal(blocks[0].level, 2)
  assert.equal(blocks[1].ordered, false)
  assert.equal(blocks[1].items.length, 2)
  assert.equal(blocks[3].ordered, true)
  assert.deepEqual(blocks[1].items[0].find((t) => t.type === 'bold'), { type: 'bold', text: 'ammonia' })
  assert.ok(blocks[1].items[1].some((t) => t.type === 'code' && t.text === 'Ctrl+L'))
})

test('joins wrapped lines into one paragraph and ignores comments and rules', () => {
  const blocks = parseReleaseNotes('<!-- hidden -->\nFirst line\nsecond line\n\n---\n\nNext paragraph')
  assert.deepEqual(types(blocks), ['paragraph', 'paragraph'])
  assert.equal(blocks[0].inline[0].text, 'First line second line')
})

test('code fences are kept verbatim, including an unterminated one', () => {
  assert.deepEqual(parseReleaseNotes('```\nnpm i\n```'), [{ type: 'code', text: 'npm i' }])
  assert.deepEqual(parseReleaseNotes('```\nopen'), [{ type: 'code', text: 'open' }])
})

test('only http(s) links become links; javascript: and unknown HTML stay inert text; foreign images are dropped', () => {
  const hostile = parseInline('[x](javascript:alert(1)) <script>alert(1)</script> <img src=x onerror=alert(1)>')
  assert.ok(hostile.every((token) => token.type === 'text'), 'no link or image tokens produced')
  const joined = hostile.map((t) => t.text).join('')
  assert.ok(joined.includes('<script>'), 'an unknown tag is preserved as text for React to escape, never interpreted')
  assert.ok(!joined.includes('onerror'), 'an <img> from anywhere but our releases repository is dropped')

  const ok = parseInline('[docs](https://example.com/a) and http://example.com/b')
  assert.deepEqual(ok.filter((t) => t.type === 'link').map((t) => t.href), ['https://example.com/a', 'http://example.com/b'])
})

test('bare URLs do not swallow trailing punctuation', () => {
  const tokens = parseInline('See https://example.com/page.')
  assert.deepEqual(tokens.find((t) => t.type === 'link'), { type: 'link', text: 'https://example.com/page', href: 'https://example.com/page' })
  assert.equal(tokens.at(-1).text, '.')
})

test('heading keeps a trailing # that belongs to the text', () => {
  assert.equal(parseReleaseNotes('## Support for C#')[0].inline[0].text, 'Support for C#')
  assert.equal(parseReleaseNotes('## Closed heading ##')[0].inline[0].text, 'Closed heading')
})

test('handles empty and missing notes', () => {
  assert.deepEqual(parseReleaseNotes(''), [])
  assert.deepEqual(parseReleaseNotes(undefined), [])
  assert.deepEqual(parseReleaseNotes(null), [])
})

// ---- Release notes are written for GitHub's page: markdown mixed with HTML ----------------------

const SHOT = 'https://raw.githubusercontent.com/Aquaman-TSH/aquasentinel-releases/main/screenshots/3.84/home-hub.png'

// Lines copied from the real 3.84.5 release notes, which the page used to print as raw code.
const REAL_NOTES = [
  '<a id="top"></a>',
  '',
  '<div align="center">',
  '',
  '<img src="https://raw.githubusercontent.com/Aquaman-TSH/aquasentinel-releases/main/assets/icon-192.png" alt="Aquatic Sentinel" width="110" height="110">',
  '',
  '# Aquatic Sentinel',
  '',
  '### Current release &nbsp;·&nbsp; v1.6.0-beta.3.84.5',
  '#### Home Dashboard &nbsp;·&nbsp; Simplified Navigation &nbsp;·&nbsp; Linux / Pi server preview',
  '',
  // The badge addresses hold parentheses, e.g. channel-beta%20(pre--release): the line is copied exactly.
  '[![Version](https://img.shields.io/badge/version-1.6.0--beta.3.84.5-1f6feb?style=for-the-badge)](https://github.com/Aquaman-TSH/aquasentinel-releases/releases/tag/v1.6.0-beta.3.84.5#user-content-downloads) ![Channel](https://img.shields.io/badge/channel-beta%20(pre--release)-d29922?style=for-the-badge) ![Pro features](https://img.shields.io/badge/Pro%20features-unlocked%20free%20in%20the%20beta-2da44e?style=for-the-badge)',
  '',
  "**[⬇ Downloads](https://github.com/Aquaman-TSH/aquasentinel-releases/releases/tag/v1.6.0-beta.3.84.5#user-content-downloads)** &nbsp;·&nbsp; **[✨ What's new](https://github.com/Aquaman-TSH/aquasentinel-releases/releases/tag/v1.6.0-beta.3.84.5#user-content-whats-new)**",
  '',
  '</div>',
  '',
  '## <a id="downloads"></a>Downloads',
  '',
  '### <img src="https://cdn.jsdelivr.net/gh/devicons/devicons@2.18.0/icons/windows11/windows11-original.svg" alt="Windows" height="24"> **Windows: [AquaSentinel-Setup-1.6.0.exe](https://github.com/Aquaman-TSH/aquasentinel-releases/releases/download/v1/AquaSentinel-Setup-1.6.0.exe)**',
  '',
  '## <a id="-new-the-home-page"></a>🏠 New: the Home page — a dashboard for the house',
  '',
  `<p><img src="${SHOT}" alt="The Home page: six tiles" width="760"></p>`,
  '',
  '- **Installing is one step.** Double-click the `.deb`, or run `sudo apt install ./<the file>.deb` (for the `.tar.gz`, run the installer).',
  '3. On a **Samsung** phone, also check Settings, and make sure *Put unused apps to sleep* is off.',
  '',
  '[↑ Return to Top of Page](#user-content-top)',
  '',
  '| | |',
  '|---|---|',
  '| OS | Windows 10 or Windows 11 (64-bit) |',
  '| RAM | 4 GB minimum, 8 GB recommended |',
].join('\r\n')

// Everything the old page showed as code or stray punctuation.
const leftovers = (text) => text.match(/<\/?[a-z]+[^>]*>|&nbsp;|&amp;|!\[|\]\(|\*\*|user-content-top|shields\.io|style=|-[0-9a-f]{6}\)?(?:\?|\b)/i)

function visibleText(blocks) {
  const out = []
  const walk = (tokens) => {
    for (const token of tokens) {
      if (token.type === 'bold' && token.children) walk(token.children)
      else if (token.type === 'text' || token.type === 'bold' || token.type === 'em' || token.type === 'link') out.push(token.text)
      // code tokens are verbatim by design; images carry only alt text, which is not shown as text
    }
  }
  for (const block of blocks) {
    if (block.inline) walk(block.inline)
    if (block.items) block.items.forEach(walk)
    if (block.header) block.header.forEach(walk)
    if (block.rows) block.rows.forEach((row) => row.forEach(walk))
  }
  return out.join('\n')
}

test('the real release notes no longer show HTML, entities or stray markdown', () => {
  const blocks = parseReleaseNotes(REAL_NOTES)
  const text = visibleText(blocks)
  assert.equal(leftovers(text), null, `leftover markup in: ${leftovers(text)?.[0]}`)
  assert.ok(text.includes('Current release \u00a0·\u00a0 v1.6.0-beta.3.84.5'), '&nbsp; became a space')
  assert.ok(!blocks.some((block) => block.inline?.length === 0), 'no empty block left behind by <div> or <a id>')
  assert.ok(!blocks.some((block) => block.type === 'heading' && block.inline.some((t) => t.text?.includes('id='))))
})

test('layout-only HTML is dropped and invisible anchors vanish, headings keep their words', () => {
  assert.deepEqual(parseReleaseNotes('<a id="top"></a>\n\n<div align="center">\n\n</div>'), [])
  const [heading] = parseReleaseNotes('## <a id="downloads"></a>Downloads')
  assert.deepEqual(heading, { type: 'heading', level: 2, inline: [{ type: 'text', text: 'Downloads' }] })
})

test('a link inside bold is a link, and code inside bold is code', () => {
  const [bold] = parseInline('**[⬇ Downloads](https://example.com/dl#x)**')
  assert.deepEqual(bold, { type: 'bold', children: [{ type: 'link', text: '⬇ Downloads', href: 'https://example.com/dl#x' }] })
  const [withCode] = parseInline('**Windows: `a.exe`**')
  assert.deepEqual(withCode.children.map((t) => t.type), ['text', 'code'])
})

test('italic text is emphasis, and a lone asterisk is not', () => {
  assert.deepEqual(parseInline('check *Put unused apps to sleep* now').map((t) => t.type), ['text', 'em', 'text'])
  assert.deepEqual(parseInline('5 * 3 * 2'), [{ type: 'text', text: '5 * 3 * 2' }])
})

test('entities are decoded to text and never interpreted as markup', () => {
  assert.equal(decodeEntities('a&nbsp;&middot;&nbsp;b &amp; c &lt;b&gt; &#169; &#x2192; &unknown;'), 'a\u00a0\u00b7\u00a0b & c <b> \u00a9 \u2192 &unknown;')
  assert.equal(decodeEntities('&#0; &#1114112;'), '&#0; &#1114112;', 'control and out-of-range code points are left alone')
  assert.deepEqual(parseInline('&lt;script&gt;'), [{ type: 'text', text: '<script>' }])
})

test('addresses with parentheses are read whole: a badge is dropped completely, a link keeps its address', () => {
  assert.deepEqual(parseInline('![Channel](https://img.shields.io/badge/channel-beta%20(pre--release)-d29922?style=for-the-badge)'), [])
  assert.deepEqual(parseInline('before ![Channel](https://img.shields.io/badge/a%20(b)-d29922?style=for-the-badge) after'), [{ type: 'text', text: 'before  after' }])
  assert.deepEqual(parseInline('[Fish](https://en.wikipedia.org/wiki/Fish_(disambiguation)) next'), [
    { type: 'link', text: 'Fish', href: 'https://en.wikipedia.org/wiki/Fish_(disambiguation)' },
    { type: 'text', text: ' next' },
  ])
})

test('code spans stay verbatim, including angle brackets and entities', () => {
  assert.deepEqual(parseInline('`sudo apt install ./<the file>.deb` and `&nbsp;`').filter((t) => t.type === 'code').map((t) => t.text), [
    'sudo apt install ./<the file>.deb',
    '&nbsp;',
  ])
})

test('screenshots from the releases repository are shown with their size; badges and icons are not', () => {
  const [html] = parseInline(`<img src="${SHOT}" alt="The Home page: six tiles &amp; more" width="760" height="428">`)
  assert.deepEqual(html, { type: 'image', src: SHOT, alt: 'The Home page: six tiles & more', width: 760, height: 428 })
  const [markdown] = parseInline(`![Home](${SHOT})`)
  assert.equal(markdown.type, 'image')
  const [linked] = parseInline(`[![Home](${SHOT})](https://example.com/full)`)
  assert.deepEqual([linked.type, linked.href], ['image', 'https://example.com/full'])

  assert.deepEqual(parseInline('![Version](https://img.shields.io/badge/version-1-blue)'), [])
  assert.deepEqual(parseInline('[![Version](https://img.shields.io/badge/version-1-blue)](https://example.com/x)'), [])
  assert.deepEqual(parseInline('<img src="https://cdn.jsdelivr.net/gh/devicons/x.svg" alt="Windows" height="24">'), [])
  assert.deepEqual(parseInline('<img alt="no source">'), [])
})

test('only images from our own releases repository pass the image check', () => {
  assert.ok(safeImageSrc(SHOT))
  for (const bad of [
    'http://raw.githubusercontent.com/Aquaman-TSH/aquasentinel-releases/main/a.png', // not https
    'https://raw.githubusercontent.com.evil.example/Aquaman-TSH/aquasentinel-releases/a.png', // look-alike host
    'https://raw.githubusercontent.com@evil.example/Aquaman-TSH/aquasentinel-releases/a.png', // credentials trick
    'https://raw.githubusercontent.com:8443/Aquaman-TSH/aquasentinel-releases/a.png', // other port
    'https://raw.githubusercontent.com/someone-else/aquasentinel-releases/main/a.png', // another owner
    'https://raw.githubusercontent.com/Aquaman-TSH/aquasentinel-releases/../../evil/x/a.png', // path traversal
    'https://github.com/Aquaman-TSH/aquasentinel-releases/raw/main/a.png', // another host
    'javascript:alert(1)',
    'data:image/svg+xml,<svg onload=alert(1)>',
    '',
    undefined,
  ]) {
    assert.equal(safeImageSrc(bad), '', `rejected: ${bad}`)
  }
})

test('"return to top" links are dropped, other in-page links keep their words as plain text', () => {
  assert.deepEqual(parseReleaseNotes('[↑ Return to Top of Page](#user-content-top)'), [])
  assert.deepEqual(parseInline('See [Known issues](#user-content-known-issues).'), [{ type: 'text', text: 'See Known issues.' }])
  assert.deepEqual(parseInline('[mail us](mailto:a@example.com)'), [{ type: 'text', text: 'mail us' }])
})

test('markdown tables become tables; an empty header row is dropped', () => {
  const [table, after] = parseReleaseNotes('| | |\n|---|---|\n| OS | Windows 10 |\n| RAM | 4 GB |\n\nAfter the table')
  assert.equal(table.type, 'table')
  assert.equal(table.header, null)
  assert.deepEqual(table.rows.map((row) => row.map((cell) => cell[0].text)), [['OS', 'Windows 10'], ['RAM', '4 GB']])
  assert.equal(after.type, 'paragraph')

  const [withHeader] = parseReleaseNotes('| Item | Value |\n| --- | --- |\n| a | b |')
  assert.deepEqual(withHeader.header.map((cell) => cell[0].text), ['Item', 'Value'])
  assert.deepEqual(withHeader.rows.length, 1)
})

test('a summarized release keeps the same safety rules', () => {
  const summary = summarizeRelease({
    tag_name: 'v1.6.0-beta.3.84.5',
    body: `<div align="center">\n\n<img src="https://evil.example/x.png" onerror="alert(1)">\n\n<p><img src="${SHOT}" alt="Home" width="760"></p>\n</div>`,
  })
  assert.deepEqual(summary.blocks.map((block) => block.type), ['paragraph'])
  assert.deepEqual(summary.blocks[0].inline.map((token) => token.type), ['image'])
})

test('summarizeRelease extracts the fields the page needs', () => {
  const summary = summarizeRelease({
    id: 7,
    tag_name: 'v1.6.0-beta.3.84.5',
    name: 'Aquatic Sentinel 3.84.5',
    prerelease: true,
    published_at: '2026-12-02T10:00:00Z',
    html_url: 'https://github.com/Aquaman-TSH/aquasentinel-releases/releases/tag/v1.6.0-beta.3.84.5',
    body: '* One fix',
  })
  assert.equal(summary.version, '3.84.5')
  assert.equal(summary.title, 'Aquatic Sentinel 3.84.5')
  assert.equal(summary.prerelease, true)
  assert.equal(summary.blocks.length, 1)
  assert.ok(summary.url.endsWith('/tag/v1.6.0-beta.3.84.5'))
})

test('summarizeRelease falls back for missing names and never links outside the releases repo', () => {
  const summary = summarizeRelease({ tag_name: 'v1.6.0-beta.3.84.5', html_url: 'https://evil.example/x', body: null })
  assert.equal(summary.title, 'Aquatic Sentinel 3.84.5')
  assert.equal(summary.url, RELEASES_PAGE_URL)
  assert.deepEqual(summary.blocks, [])
  assert.doesNotThrow(() => summarizeRelease(undefined))
})

// Guard: a rating or review count must come from reviews that can be verified, so it
// should not be hard-coded here. (It also feeds search-engine structured data.)
test('product data carries no hard-coded rating or review count', () => {
  for (const product of products) {
    assert.ok(!('rating' in product) && !('reviewCount' in product), `${product.slug} has a hard-coded rating`)
  }
})

test('the home page still has a featured product, and the badge makes no popularity claim', () => {
  const featured = getFeaturedProducts()
  assert.ok(featured.length >= 1)
  for (const product of products) assert.ok(!/best[- ]?seller|top rated|#1/i.test(product.badge ?? ''), product.slug)
})

test('stat counters never invent numbers: no random values, no ticking past the real value', async () => {
  const { readFileSync } = await import('node:fs')
  const source = readFileSync(new URL('../src/components/ui/AnimatedCounter.jsx', import.meta.url), 'utf8')
  assert.ok(!/Math\.random/.test(source), 'AnimatedCounter must not use random numbers')
  assert.ok(!/setInterval/.test(source), 'AnimatedCounter must not keep ticking after it reaches its value')
})
