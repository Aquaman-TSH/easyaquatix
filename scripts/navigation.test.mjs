import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { posts } from '../src/data/blog.js'

// These are structure guards. The behaviour itself (a clicked link opens at the top of the next
// page) needs a real browser; it is checked by running the built site in Playwright.
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')

test('a scroll reset is mounted inside the router so every page change starts at the top', () => {
  const app = read('src/App.jsx')
  assert.match(app, /import ScrollToTop from '\.\/components\/layout\/ScrollToTop\.jsx'/)
  const router = app.slice(app.indexOf('<BrowserRouter>'), app.indexOf('</BrowserRouter>'))
  assert.ok(router.includes('<ScrollToTop />'), '<ScrollToTop /> must render inside <BrowserRouter>')
})

test('the scroll reset leaves back and forward to the browser and keys on every navigation', () => {
  const src = read('src/components/layout/ScrollToTop.jsx')
  assert.match(src, /navigationType === 'POP'/, 'back/forward keep the reader where they were')
  assert.match(src, /window\.scrollTo\(0, 0\)/)
  assert.match(src, /\bkey\b/, 'keyed on location.key so a link to the current page also returns to the top')
})

test('the home page pill links to the beginner guide and it exists', () => {
  const home = read('src/pages/Home.jsx')
  const slug = 'how-to-succeed-in-fish-keeping'
  assert.ok(posts.some((p) => p.slug === slug), 'the post the pill links to exists in blog.js')
  const pill = home.match(/<Link\s+to="\/blog\/how-to-succeed-in-fish-keeping"[\s\S]*?<\/Link>/)
  assert.ok(pill, 'the pill is a router Link to the article, not a raw <a>')
  assert.match(pill[0], /New: How to Succeed in Fish Keeping/)
  assert.doesNotMatch(pill[0], /target=/, 'an internal link opens in the same tab')
  assert.doesNotMatch(home, /Health Problems and Disease Diagnosis/, 'the old pill text is gone')
})

test('the home page feature rows that slide in from the right cannot make the page scroll sideways', () => {
  const home = read('src/pages/Home.jsx')
  // .anim-hidden-right starts at translateX(48px) until the row scrolls into view.
  assert.match(read('src/index.css'), /\.anim-hidden-right\s*{[^}]*translateX\(48px\)/)
  const tag = home.match(/<section className="([^"]*)">\s*<div className="max-w-7xl[^"]*">\s*<AnimSection className="text-center mb-16">\s*<h2[^>]*>Why Easy Aquatix\?/)
  assert.ok(tag, 'found the Why Easy Aquatix section')
  assert.match(tag[1], /\boverflow-x-clip\b/, 'the section that holds the right-sliding rows clips sideways overflow')
})

test('the header switches to the menu button before the ten desktop links stop fitting', () => {
  const header = read('src/components/layout/Header.jsx')
  // The ten links need about 774px at the tighter spacing, so with the logo, cart and page padding
  // they fit from 1024px (lg). Below that the menu button is used. Showing them from md (768px)
  // squeezed the logo to nothing and pushed Contact and the cart off screen.
  assert.match(header, /<nav className="hidden lg:flex[^"]*"/, 'desktop links start at lg')
  assert.match(header, /className="lg:hidden p-2/, 'the menu button is hidden from lg')
  assert.match(header, /<nav className="lg:hidden border-t/, 'the open menu is hidden from lg')
  assert.doesNotMatch(header, /\bmd:(hidden|flex)\b/, 'no md switch is left that disagrees with the lg one')
  assert.match(header, /gap-4 xl:gap-8/, 'tighter spacing between lg and xl, the roomy spacing from xl')
  assert.match(header, /<Link to="\/" className="flex shrink-0/, 'the logo cannot be squeezed by the links')
  assert.match(header, /whitespace-nowrap/, 'links do not wrap onto two lines')
})
