import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { posts } from '../src/data/blog.js'
import { products } from '../src/data/products.js'
import { getBlogPostMeta, pageMeta } from '../src/data/pageMeta.js'
import { stockingAssessment } from '../src/services/aquariumTools.js'
import { toolPath, tools } from '../src/data/tools.js'
import { ogCardSlugs } from '../src/data/ogCards.js'
import { DEFAULT_OG_IMAGE, SITE_URL, buildHeadTags, canonicalUrl, resolveOgImage } from '../src/lib/seo.js'
import { blogPostingLd, productLd } from '../src/lib/structuredData.js'
import { smartAquariumFaqs } from '../src/data/smartAquarium.js'
import { NOT_FOUND_ENTRY, buildSitemap, escapeHtml, getRouteEntries, outputFileFor, renderPage } from './seo.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const template = readFileSync(path.join(root, 'index.html'), 'utf8')
const count = (haystack, needle) => haystack.split(needle).length - 1

test('every static route in routes.jsx has page metadata, and nothing extra', () => {
  const routes = readFileSync(path.join(root, 'src/routes.jsx'), 'utf8')
  const paths = [...routes.matchAll(/<Route path="([^"]+)"/g)]
    .map((match) => match[1])
    .filter((p) => p !== '*' && !p.includes(':'))
  assert.deepEqual([...paths].sort(), Object.keys(pageMeta).sort())
})

test('titles and descriptions are present and unique across every page', () => {
  const entries = getRouteEntries()
  const titles = new Set()
  const descriptions = new Set()
  for (const { path: p, meta } of entries) {
    assert.ok(meta.title, `${p} has a title`)
    assert.ok(meta.description, `${p} has a description`)
    assert.ok(!titles.has(meta.title), `duplicate title: ${meta.title}`)
    assert.ok(!descriptions.has(meta.description), `duplicate description on ${p}`)
    titles.add(meta.title)
    descriptions.add(meta.description)
  }
})

test('canonicalUrl has no trailing slash except for the home page', () => {
  assert.equal(canonicalUrl('/'), `${SITE_URL}/`)
  assert.equal(canonicalUrl('/blog/'), `${SITE_URL}/blog`)
  assert.equal(canonicalUrl('/blog/post'), `${SITE_URL}/blog/post`)
})

test('SVG images fall back to the default social card; raster images are kept', () => {
  assert.equal(resolveOgImage('/images/blog/post.svg'), DEFAULT_OG_IMAGE)
  assert.equal(resolveOgImage(undefined), DEFAULT_OG_IMAGE)
  assert.equal(resolveOgImage('/images/blog/cycling-guide.jpg'), '/images/blog/cycling-guide.jpg')
})

test('buildHeadTags: noindex pages get robots and no canonical', () => {
  const find = (tags, key, value) => tags.find((tag) => tag.attrs[key] === value)
  const indexable = buildHeadTags({ title: 'T', description: 'D', path: '/about' }).tags
  assert.equal(find(indexable, 'rel', 'canonical').attrs.href, `${SITE_URL}/about`)
  assert.equal(find(indexable, 'name', 'robots'), undefined)

  const hidden = buildHeadTags({ title: 'T', description: 'D', path: '/cart', noindex: true }).tags
  assert.equal(find(hidden, 'name', 'robots').attrs.content, 'noindex, follow')
  assert.equal(find(hidden, 'rel', 'canonical'), undefined)
})

test('buildHeadTags: social image URLs are absolute and articles carry publish data', () => {
  const { tags } = buildHeadTags({
    title: 'T',
    description: 'D',
    path: '/blog/x',
    type: 'article',
    publishedTime: '2026-01-02',
    section: 'Fish Care',
  })
  const prop = (name) => tags.find((tag) => tag.attrs.property === name)?.attrs.content
  assert.equal(prop('og:image'), `${SITE_URL}${DEFAULT_OG_IMAGE}`)
  assert.equal(tags.find((tag) => tag.attrs.name === 'twitter:image').attrs.content, `${SITE_URL}${DEFAULT_OG_IMAGE}`)
  assert.equal(prop('og:type'), 'article')
  assert.equal(prop('article:published_time'), '2026-01-02')
  assert.equal(prop('article:section'), 'Fish Care')
})

test('sitemap lists every post and product once, and excludes noindex pages', () => {
  const sitemap = buildSitemap(getRouteEntries())
  const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1])

  assert.equal(new Set(locs).size, locs.length, 'no duplicate URLs')
  assert.ok(locs.every((loc) => loc.startsWith(`${SITE_URL}/`)))
  for (const post of posts) assert.ok(locs.includes(`${SITE_URL}/blog/${post.slug}`), post.slug)
  for (const product of products) assert.ok(locs.includes(`${SITE_URL}/product/${product.slug}`), product.slug)
  assert.ok(!locs.includes(`${SITE_URL}/cart`), 'cart is noindex')
  assert.ok(locs.includes(`${SITE_URL}/tools`) && locs.includes(`${SITE_URL}/downloads`))
  for (const tool of tools) assert.ok(locs.includes(`${SITE_URL}${toolPath(tool)}`), tool.slug)
  // 16 indexable static pages + posts + products + calculators
  assert.equal(locs.length, 16 + posts.length + products.length + tools.length)
  // the product slugs the old hand-written sitemap listed do not exist
  assert.ok(!locs.some((loc) => loc.includes('aquatic-sentinel-pro')))
})

test('every share image a page points at exists in public/', () => {
  for (const { path: p, meta } of getRouteEntries()) {
    const image = resolveOgImage(meta.image)
    assert.ok(existsSync(path.join(root, 'public', image)), `${p}: missing public${image}`)
  }
})

test('SVG artwork has no bare "&", which would stop browsers from showing it', () => {
  const dir = path.join(root, 'public/images/blog')
  for (const file of readdirSync(dir).filter((name) => name.endsWith('.svg'))) {
    assert.doesNotMatch(readFileSync(path.join(dir, file), 'utf8'), /&(?!(amp|lt|gt|quot|apos|#\d+|#x[\da-f]+);)/i, file)
  }
})

test('posts with a generated card use it; others fall back to a raster image or the default', () => {
  const entries = getRouteEntries()
  for (const post of posts) {
    const { meta } = entries.find((e) => e.path === `/blog/${post.slug}`)
    const image = resolveOgImage(meta.image)
    assert.ok(!image.endsWith('.svg'), post.slug)
    if (ogCardSlugs.has(post.slug)) assert.equal(image, `/images/og/blog/${post.slug}.jpg`)
  }
})

test('outputFileFor maps routes to files that Cloudflare Pages serves without a redirect', () => {
  // blog/index.html would be served at /blog/, so the canonical URL /blog would redirect.
  assert.equal(outputFileFor('/'), 'index.html')
  assert.equal(outputFileFor('/blog'), 'blog.html')
  assert.equal(outputFileFor('/blog/some-post'), 'blog/some-post.html')
  assert.equal(outputFileFor(NOT_FOUND_ENTRY.path), '404.html')
})

test('renderPage puts the page content in #root, marks its URL, and stays idempotent', () => {
  const entry = getRouteEntries().find((e) => e.path === '/tools')
  const body = '<div><h1>Tools</h1><p>Costs $1 &amp; $& up</p></div>'
  const html = renderPage(template, entry, body)
  assert.ok(html.includes(`<!--email_off--><div id="root" data-prerendered="/tools">${body}</div><!--/email_off-->`))
  assert.equal(count(html, 'id="root"'), 1)
  assert.ok(html.includes('src="/src/main.jsx"'), 'the app script after #root survives')
  assert.equal(renderPage(html, entry, body), html)
})

test('the 404 page is noindex, has no canonical, and is not in the sitemap', () => {
  const html = renderPage(template, NOT_FOUND_ENTRY)
  assert.ok(html.includes('content="noindex, follow"'))
  assert.equal(count(html, 'rel="canonical"'), 0)
  assert.ok(!buildSitemap(getRouteEntries()).includes('/404'))
})

test('static page titles and descriptions fit in a search result', () => {
  for (const [p, meta] of Object.entries(pageMeta)) {
    assert.ok(meta.title.length <= 65, `${p}: title is ${meta.title.length} characters`)
    assert.ok(meta.description.length <= 165, `${p}: description is ${meta.description.length} characters`)
  }
})

test('every calculator page has its own form, search text, charts and working links', () => {
  const paths = new Set(getRouteEntries().map((entry) => entry.path))
  const forms = readFileSync(path.join(root, 'src/components/tools/calculators.jsx'), 'utf8')
  const available = forms.slice(forms.indexOf('export const calculators'))
  assert.equal(new Set(tools.map((tool) => tool.form)).size, tools.length)

  for (const tool of tools) {
    assert.match(available, new RegExp(`['\\s]${tool.form}'?:`), `${tool.slug}: no form called ${tool.form}`)
    assert.ok(tool.title.length <= 65, `${tool.slug}: title is ${tool.title.length} characters`)
    assert.ok(tool.description.length <= 165, `${tool.slug}: description is ${tool.description.length} characters`)
    assert.ok(tool.faqs.every((faq) => faq.question.endsWith('?') && faq.answer.length > 40), tool.slug)

    const tables = tool.sections.flatMap((section) => [section.table, ...(section.tables ?? [])]).filter(Boolean)
    assert.ok(tables.length > 0, `${tool.slug} has no chart`)
    for (const { caption, columns, rows } of tables) {
      assert.ok(rows.every((row) => row.length === columns.length), `${tool.slug}: ${caption}`)
      assert.doesNotMatch(rows.flat().join(' '), /NaN|undefined|null/, `${tool.slug}: ${caption}`)
      assert.equal(new Set(rows.map((row) => row[0])).size, rows.length, `${tool.slug}: a row is listed twice in ${caption}`)
    }
    for (const link of tool.links) {
      if (link.to) assert.ok(paths.has(link.to), `${tool.slug} links to ${link.to}`)
      else assert.ok(link.href.startsWith('https://as.easyaquatix.com/problems'), link.href)
    }
  }
})

test('the examples in the calculator text match what the calculators say', () => {
  const answer = (slug, question) =>
    tools.find((tool) => tool.slug === slug).faqs.find((faq) => faq.question.includes(question)).answer

  const ten = stockingAssessment(10, [{ presetId: 'neon-tetra', count: 6 }])
  assert.equal(ten.totalInches, ten.conservativeInches)
  assert.ok(answer('fish-stocking-calculator', '10 gallon').includes(`${ten.conservativeInches} inches`))
  const twenty = stockingAssessment(20, [{ presetId: 'betta', count: 1 }])
  assert.ok(answer('fish-stocking-calculator', '20 gallon').includes(`${twenty.conservativeInches} inches`))
  assert.ok(answer('aquarium-volume-calculator', 'weigh').includes('about 459 pounds'))
})

test('a long post title goes without the site name, so search results show all of it', () => {
  const [long, short] = [posts.find((post) => post.title.length > 50), posts.find((post) => post.title.length < 40)]
  assert.equal(getBlogPostMeta(long).title, long.title)
  assert.equal(getBlogPostMeta(short).title, `${short.title} | Easy Aquatix`)
})

test('the pages that should rank for smart aquarium and IoT searches say so', () => {
  const text = (p) => `${pageMeta[p].title} ${pageMeta[p].description}`
  for (const p of ['/', '/smart-aquarium', '/faq']) {
    assert.match(text(p), /smart aquarium/i, p)
    assert.match(text(p), /\bIoT\b/, p)
  }
  assert.match(text('/downloads'), /aquarium software/i)
  assert.ok(smartAquariumFaqs.every((faq) => faq.question.endsWith('?') && faq.answer.length > 40))
})

test('links between pages inside blog posts lead to a page that exists', () => {
  const paths = new Set(getRouteEntries().map((entry) => entry.path))
  for (const post of posts) {
    for (const [, target] of post.content.matchAll(/\]\((\/[^)\s#?]*)/g)) {
      if (/\.\w+$/.test(target)) continue // images and downloads
      assert.ok(paths.has(target), `${post.slug} links to ${target}`)
    }
  }
})

test('post and product structured data use absolute URLs and raster images', () => {
  for (const data of [...posts.map(blogPostingLd), ...products.map(productLd)]) {
    assert.ok(data.image.startsWith(`${SITE_URL}/`), data.image)
    assert.doesNotMatch(data.image, /\.svg$/)
    assert.ok(data.url.startsWith(`${SITE_URL}/`), data.url)
  }
})

test('renderPage escapes text, keeps "$" literal, and cannot be broken out of', () => {
  const entry = {
    path: '/blog/x',
    meta: {
      title: 'Fish & "Chips" <b> | Easy Aquatix',
      description: 'Heaters cost $8-12 and $& more, see "this".',
      path: '/blog/x',
    },
    jsonLd: [{ name: '</script><script>alert(1)</script>' }],
  }
  const html = renderPage(template, entry)

  assert.ok(html.includes('<title>Fish &amp; &quot;Chips&quot; &lt;b&gt; | Easy Aquatix</title>'))
  assert.ok(html.includes('content="Heaters cost $8-12 and $&amp; more, see &quot;this&quot;."'))
  assert.equal(count(html, '</script><script>alert(1)'), 0)
  assert.equal(count(html, '<title>'), 1)
  assert.equal(count(html, 'name="description"'), 1)
})

test('renderPage is idempotent', () => {
  const entry = getRouteEntries().find((e) => e.path === '/')
  const once = renderPage(template, entry)
  assert.equal(renderPage(once, entry), once)
})

test('every route renders exactly one of each key tag', () => {
  for (const entry of getRouteEntries()) {
    const html = renderPage(template, entry)
    const indexable = !entry.meta.noindex
    assert.equal(count(html, '<title>'), 1, entry.path)
    assert.equal(count(html, 'name="description"'), 1, entry.path)
    assert.equal(count(html, 'property="og:title"'), 1, entry.path)
    assert.equal(count(html, 'property="og:image"'), 1, entry.path)
    assert.equal(count(html, 'rel="canonical"'), indexable ? 1 : 0, entry.path)
    assert.equal(count(html, 'name="robots"'), indexable ? 0 : 1, entry.path)
    // the template's own head content survives
    assert.ok(html.includes('rel="icon"') && html.includes('id="root"'), entry.path)
  }
})

test('downloads page carries SoftwareApplication data driven by the platform list, with no rating', () => {
  const html = renderPage(template, getRouteEntries().find((e) => e.path === '/downloads'))
  const match = html.match(/<script type="application\/ld\+json" data-seo-ld="[^"]+">(.+?)<\/script>/)
  const data = JSON.parse(match[1])
  assert.equal(data['@type'], 'SoftwareApplication')
  assert.equal(data.operatingSystem, 'Windows, Macintosh, Linux, Android')
  assert.equal(data.offers.price, '0')
  assert.equal(data.aggregateRating, undefined)
})

test('home page carries Organization and WebSite data; posts carry breadcrumbs', () => {
  const entries = getRouteEntries()
  const home = renderPage(template, entries.find((e) => e.path === '/'))
  assert.ok(home.includes('"@type":"Organization"') && home.includes('"@type":"WebSite"'))

  const post = renderPage(template, entries.find((e) => e.path === `/blog/${posts[0].slug}`))
  assert.ok(post.includes('"@type":"BreadcrumbList"'))
  assert.ok(post.includes(`data-seo-ld="${escapeHtml(`${SITE_URL}/blog/${posts[0].slug}`)}"`))
})
