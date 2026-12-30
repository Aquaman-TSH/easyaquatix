// Runs after `vite build` (see package.json "build"). Writes the sitemap, one HTML file per
// route and 404.html into dist/, so crawlers and link previews see each page's real title,
// tags and text. The text comes from the server bundle in dist-ssr/, which is removed after.
//
// Every route of the app must be listed by getRouteEntries(): with a 404.html in place,
// Cloudflare Pages no longer falls back to index.html for URLs that have no file.

import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { NOT_FOUND_ENTRY, buildSitemap, getRouteEntries, outputFileFor, renderPage } from './seo.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dist = path.join(root, 'dist')
const ssrDir = path.join(root, 'dist-ssr')

const { render } = await import(pathToFileURL(path.join(ssrDir, 'entry-server.js')).href)
const template = await readFile(path.join(dist, 'index.html'), 'utf8')
const entries = getRouteEntries()

for (const entry of [...entries, NOT_FOUND_ENTRY]) {
  const file = path.join(dist, outputFileFor(entry.path))
  const body = render(entry.path)
  if (!body.includes('<h1')) throw new Error(`seo: ${entry.path} rendered without a heading`)
  await mkdir(path.dirname(file), { recursive: true })
  await writeFile(file, renderPage(template, entry, body))
}

const sitemap = buildSitemap(entries)
await writeFile(path.join(dist, 'sitemap.xml'), sitemap)
await rm(ssrDir, { recursive: true, force: true })

const urlCount = (sitemap.match(/<url>/g) || []).length
console.log(`seo: wrote ${entries.length} pages, 404.html and a sitemap with ${urlCount} URLs`)
