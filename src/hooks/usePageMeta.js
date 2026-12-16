import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { buildHeadTags, canonicalUrl, tagSelector } from '../lib/seo.js'

// Applies a page's SEO tags to <head>. Production HTML is prerendered with the same
// tags (scripts/seo.mjs), so this keeps them correct during in-app navigation and
// for crawlers that run JavaScript.
//
// meta: { title, description, path?, image?, type?, noindex?, publishedTime?, section? }
// `path` defaults to the current URL path.
export function usePageMeta(meta) {
  const { pathname } = useLocation()
  const { title, description, path, image, type, noindex, publishedTime, section } = meta || {}

  useEffect(() => {
    if (!title || !description) return

    const pagePath = path ?? pathname
    const head = buildHeadTags({ title, description, path: pagePath, image, type, noindex, publishedTime, section })

    document.title = head.title

    const wanted = new Set()
    for (const tag of head.tags) {
      const selector = tagSelector(tag)
      wanted.add(selector)
      let el = document.head.querySelector(selector)
      if (!el) {
        el = document.createElement(tag.tag)
        document.head.appendChild(el)
      }
      for (const [name, value] of Object.entries(tag.attrs)) el.setAttribute(name, value)
    }

    // Tags a previous page set that this page does not want (e.g. noindex on /cart).
    for (const selector of ['meta[name="robots"]', 'link[rel="canonical"]', 'meta[property="article:published_time"]', 'meta[property="article:section"]', 'meta[property="og:image:width"]', 'meta[property="og:image:height"]']) {
      if (!wanted.has(selector)) document.head.querySelector(selector)?.remove()
    }

    // Prerendered JSON-LD belongs to one URL; drop it once the visitor navigates elsewhere.
    const current = canonicalUrl(pagePath)
    document.head.querySelectorAll('script[data-seo-ld]').forEach((el) => {
      if (el.dataset.seoLd !== current) el.remove()
    })
  }, [title, description, path, pathname, image, type, noindex, publishedTime, section])
}
