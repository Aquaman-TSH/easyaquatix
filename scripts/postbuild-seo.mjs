// Runs after `vite build` (see package.json "build"). Writes the sitemap and one HTML
// file per route into dist/ so crawlers and link previews see real titles and tags.
// Deliberately does NOT create dist/404.html: Cloudflare Pages then keeps serving
// index.html for unknown URLs, which the SPA router needs.

import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildSitemap, getRouteEntries, outputFileFor, renderPage } from './seo.mjs'

const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist')

const template = await readFile(path.join(dist, 'index.html'), 'utf8')
const entries = getRouteEntries()

for (const entry of entries) {
  const file = path.join(dist, outputFileFor(entry.path))
  await mkdir(path.dirname(file), { recursive: true })
  await writeFile(file, renderPage(template, entry))
}

const sitemap = buildSitemap(entries)
await writeFile(path.join(dist, 'sitemap.xml'), sitemap)

const urlCount = (sitemap.match(/<url>/g) || []).length
console.log(`seo: wrote ${entries.length} pages and a sitemap with ${urlCount} URLs`)
