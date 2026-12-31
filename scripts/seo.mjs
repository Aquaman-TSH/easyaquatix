// Build-time SEO generation: sitemap.xml and per-route HTML for crawlers.
//
// The app is an SPA, so every URL would otherwise serve the same empty index.html (same
// <title>, no text). Social crawlers and many bots do not run JavaScript. After
// `vite build`, scripts/postbuild-seo.mjs uses these helpers to write one HTML file per
// route with that page's real tags and rendered content, plus a sitemap generated from
// the same data the app renders.
//
// Pure functions only (no file I/O) so they can be unit tested.

import { posts } from '../src/data/blog.js'
import { products } from '../src/data/products.js'
import { tools } from '../src/data/tools.js'
import { pageMeta, notFoundMeta, getBlogPostMeta, getProductMeta, getToolMeta } from '../src/data/pageMeta.js'
import { buildHeadTags, canonicalUrl } from '../src/lib/seo.js'
import { organizationLd, websiteLd, breadcrumbLd, calculatorLd, softwareApplicationLd } from '../src/lib/structuredData.js'

export const SEO_START = '<!--seo:start-->'
export const SEO_END = '<!--seo:end-->'

export function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

// Structured data for the static pages that have some.
function jsonLdFor(path) {
  if (path === '/') return [organizationLd(), websiteLd()]
  if (path === '/downloads') return [softwareApplicationLd()]
  return []
}

// Every route that should get its own prerendered HTML file.
export function getRouteEntries() {
  const latestPostDate = posts.map((post) => post.date).sort().at(-1)
  const entries = []

  for (const [path, meta] of Object.entries(pageMeta)) {
    entries.push({
      path,
      meta: { ...meta, path },
      // Home and the blog index change whenever a post is added.
      lastmod: path === '/' || path === '/blog' ? latestPostDate : undefined,
      jsonLd: jsonLdFor(path),
    })
  }

  for (const post of posts) {
    const meta = getBlogPostMeta(post)
    entries.push({
      path: meta.path,
      meta,
      lastmod: post.date,
      jsonLd: [
        breadcrumbLd([
          { name: 'Home', path: '/' },
          { name: 'Blog', path: '/blog' },
          { name: post.title, path: meta.path },
        ]),
      ],
    })
  }

  for (const tool of tools) {
    const meta = getToolMeta(tool)
    entries.push({
      path: meta.path,
      meta,
      jsonLd: [
        breadcrumbLd([
          { name: 'Home', path: '/' },
          { name: 'Aquarium Calculators', path: '/tools' },
          { name: tool.name, path: meta.path },
        ]),
        calculatorLd(tool),
      ],
    })
  }

  for (const product of products) {
    const meta = getProductMeta(product)
    entries.push({
      path: meta.path,
      meta,
      jsonLd: [
        breadcrumbLd([
          { name: 'Home', path: '/' },
          { name: 'Shop', path: '/shop' },
          { name: product.name, path: meta.path },
        ]),
      ],
    })
  }

  return entries
}

export function buildSitemap(entries) {
  const urls = entries
    .filter((entry) => !entry.meta.noindex)
    .map((entry) => {
      const lastmod = entry.lastmod ? `\n    <lastmod>${escapeHtml(entry.lastmod)}</lastmod>` : ''
      return `  <url>\n    <loc>${escapeHtml(canonicalUrl(entry.path))}</loc>${lastmod}\n  </url>`
    })
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`
}

// Where a route's HTML lives inside dist/ ('/blog/foo' -> 'blog/foo.html').
// Not 'blog/foo/index.html': Cloudflare Pages serves that at /blog/foo/ and answers
// /blog/foo, the address in our canonical tags and sitemap, with a redirect.
export function outputFileFor(path) {
  return path === '/' ? 'index.html' : `${path.replace(/^\/+|\/+$/g, '')}.html`
}

// dist/404.html. When it exists, Cloudflare Pages sends it with a real 404 status for any
// URL that has no file. Without it, every mistyped URL is a "200 OK" copy of the home page.
export const NOT_FOUND_ENTRY = { path: '/404', meta: notFoundMeta, jsonLd: [] }

function serializeTag({ tag, attrs }) {
  const attributes = Object.entries(attrs)
    .map(([name, value]) => `${name}="${escapeHtml(value)}"`)
    .join(' ')
  return `<${tag} ${attributes} />`
}

function serializeJsonLd(data, url) {
  // "<" is escaped so page text can never close the script element early.
  const json = JSON.stringify(data).replace(/</g, '\\u003c')
  return `<script type="application/ld+json" data-seo-ld="${escapeHtml(url)}">${json}</script>`
}

// Replace the first match with a literal string. A function replacer is used on purpose:
// a plain string would treat "$&" or "$1" inside page text (e.g. prices) as patterns.
function replaceRequired(html, pattern, replacement, what) {
  if (!pattern.test(html)) {
    throw new Error(`seo: template is missing ${what}`)
  }
  return html.replace(pattern, () => replacement)
}

// Matches the app's mount point, empty or already filled by an earlier run.
const ROOT = /(?:<!--email_off-->)?<div id="root"[^>]*>(?:<\/div>|[\s\S]*<\/div><!--\/email_off-->)/

// Put a page's rendered content into the mount point. `data-prerendered` tells main.jsx
// which URL the content belongs to. The email_off comments stop Cloudflare from rewriting
// email addresses inside it, which would no longer match what React expects to find.
export function insertBody(html, path, body) {
  const filled = `<!--email_off--><div id="root" data-prerendered="${escapeHtml(path)}">${body}</div><!--/email_off-->`
  return replaceRequired(html, ROOT, filled, 'the #root element')
}

// Take the built index.html and return the HTML for one route. Safe to run repeatedly.
// `body` is the page's content as HTML (src/entry-server.jsx); leave it out for tags only.
export function renderPage(template, entry, body) {
  const { title, tags } = buildHeadTags({ ...entry.meta, path: entry.path })
  const description = tags.find((tag) => tag.attrs.name === 'description')
  const rest = tags.filter((tag) => tag !== description)
  const url = canonicalUrl(entry.path)

  // Drop a block from an earlier run, including its indentation and line break, so
  // inserting it again is an exact inverse.
  let html = template.replace(new RegExp(`[ \\t]*${SEO_START}[\\s\\S]*?${SEO_END}\\n?`, 'g'), '')
  html = replaceRequired(html, /<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(title)}</title>`, '<title>')
  html = replaceRequired(html, /<meta name="description"[^>]*>/, serializeTag(description), 'a description meta tag')

  const injected = [
    SEO_START,
    ...rest.map(serializeTag),
    ...entry.jsonLd.map((data) => serializeJsonLd(data, url)),
    SEO_END,
  ]
    .map((line) => `    ${line}`)
    .join('\n')

  html = replaceRequired(html, /[ \t]*<\/head>/, `${injected}\n  </head>`, '</head>')
  return body === undefined ? html : insertBody(html, entry.path, body)
}
