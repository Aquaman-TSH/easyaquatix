// Refreshes the manual that the support assistant answers from.
//
//   npm run support:refresh   download each product's public manual and rewrite guide.json
//   npm run support:check     only say whether the committed guide is behind the public manual
//
// Only public repositories are read. `--from <dir>` uses a local copy of the manual's
// repository instead of downloading it.
//
// The check never fails a build or a deploy: with no network it says so and exits with 0.

import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildGuide } from '../support/lib/guide.js'
import { products } from '../support/products/index.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const args = process.argv.slice(2)
const checkOnly = args.includes('--check')
const localDir = args.includes('--from') ? args[args.indexOf('--from') + 1] : null

async function readSource(manual, file) {
  if (localDir) return readFile(path.join(localDir, file), 'utf8')
  const url = `https://raw.githubusercontent.com/${manual.repo}/${manual.branch}/${file}`
  const response = await fetch(url)
  if (!response.ok) throw new Error(`${url} answered ${response.status}`)
  return response.text()
}

async function build({ manual }) {
  const index = await readSource(manual, manual.index)
  const version = manual.versionPattern.exec(index)?.[1]
  if (!version) throw new Error(`no version found in ${manual.index}`)
  const folder = path.posix.dirname(manual.index)
  // The chapters are whatever the manual's own contents page links to.
  const linked = [...index.matchAll(/\]\((\d\d-[\w-]+\.md)(?:#[^)]*)?\)/g)].map((m) => `${folder}/${m[1]}`)
  const files = [...new Set(linked)].sort().concat(manual.extraFiles ?? [])
  const loaded = await Promise.all(files.map(async (file) => ({ file, markdown: await readSource(manual, file) })))
  const baseUrl = `https://github.com/${manual.repo}/blob/${manual.branch}`
  return buildGuide({ version, baseUrl, files: loaded })
}

for (const product of products) {
  const target = path.join(root, 'support/products', product.id, 'guide.json')
  let result
  try {
    result = await build(product)
  } catch (error) {
    console.log(`support: could not read the ${product.name} manual (${error.message})`)
    if (!checkOnly) process.exitCode = 1
    continue
  }
  const next = `${JSON.stringify(result.guide, null, 1)}\n`
  const current = await readFile(target, 'utf8').catch(() => '')
  const count = result.guide.chapters.reduce((sum, c) => sum + c.sections.length, 0)
  for (const link of result.broken) console.log(`support: the manual has a link to nowhere: ${link}`)
  if (current === next) {
    console.log(`support: the ${product.name} guide is up to date (${result.guide.version}, ${count} sections)`)
  } else if (checkOnly) {
    console.log(`support: WARNING the ${product.name} manual has changed. Run "npm run support:refresh" so the assistant knows.`)
  } else {
    await writeFile(target, next)
    console.log(`support: wrote ${count} sections for ${product.name} ${result.guide.version}`)
  }
}
