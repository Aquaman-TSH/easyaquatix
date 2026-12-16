import test from 'node:test'
import assert from 'node:assert/strict'
import { parseInline, parseReleaseNotes, summarizeRelease } from '../src/services/changelog.js'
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

test('only http(s) links become links; javascript: and raw HTML stay inert text', () => {
  const hostile = parseInline('[x](javascript:alert(1)) <script>alert(1)</script> <img src=x onerror=alert(1)>')
  assert.ok(hostile.every((token) => token.type === 'text'), 'no link tokens produced')
  const joined = hostile.map((t) => t.text).join('')
  assert.ok(joined.includes('<script>'), 'HTML is preserved as text for React to escape, never interpreted')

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
