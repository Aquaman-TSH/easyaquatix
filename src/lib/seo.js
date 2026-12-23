// Shared SEO helpers. Imported by the browser (usePageMeta) AND by the build-time
// generator (scripts/seo.mjs), so this file must stay free of browser APIs, JSX and
// extensionless relative imports.

export const SITE_URL = 'https://easyaquatix.com'
export const SITE_NAME = 'Easy Aquatix'
export const DEFAULT_OG_IMAGE = '/images/og/default.jpg'

// Dimensions of the social cards we generate (public/images/og/). Only advertised
// for those images; other images (e.g. blog JPEGs) have their own sizes.
export const OG_CARD_SIZE = { width: 1200, height: 630 }

// Social crawlers (Facebook, X, LinkedIn, Slack...) do not render SVG previews.
const RASTER_IMAGE = /\.(png|jpe?g|webp|gif)$/i

export function canonicalUrl(path = '/') {
  const withSlash = path.startsWith('/') ? path : `/${path}`
  const clean = withSlash === '/' ? '/' : withSlash.replace(/\/+$/, '')
  return `${SITE_URL}${clean}`
}

export function absoluteUrl(path) {
  if (/^https?:\/\//i.test(path)) return path
  return `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`
}

export function resolveOgImage(image) {
  return image && RASTER_IMAGE.test(image) ? image : DEFAULT_OG_IMAGE
}

/**
 * Build the head tags for a page.
 * Returns { title, tags } where each tag is { tag: 'meta' | 'link', attrs }.
 * Every tag is identifiable via tagSelector(), so the client can update it in place.
 */
export function buildHeadTags({
  title,
  description,
  path = '/',
  image,
  type = 'website',
  noindex = false,
  publishedTime,
  section,
}) {
  const url = canonicalUrl(path)
  const ogImage = absoluteUrl(resolveOgImage(image))
  const isOgCard = ogImage.includes('/images/og/')
  const tags = []
  const meta = (key, value, content) => tags.push({ tag: 'meta', attrs: { [key]: value, content } })

  meta('name', 'description', description)
  if (noindex) {
    meta('name', 'robots', 'noindex, follow')
  } else {
    tags.push({ tag: 'link', attrs: { rel: 'canonical', href: url } })
  }

  meta('property', 'og:site_name', SITE_NAME)
  meta('property', 'og:locale', 'en_US')
  meta('property', 'og:type', type)
  meta('property', 'og:title', title)
  meta('property', 'og:description', description)
  meta('property', 'og:url', url)
  meta('property', 'og:image', ogImage)
  if (isOgCard) {
    meta('property', 'og:image:width', String(OG_CARD_SIZE.width))
    meta('property', 'og:image:height', String(OG_CARD_SIZE.height))
  }
  meta('property', 'og:image:alt', title)
  if (type === 'article') {
    if (publishedTime) meta('property', 'article:published_time', publishedTime)
    if (section) meta('property', 'article:section', section)
  }

  meta('name', 'twitter:card', 'summary_large_image')
  meta('name', 'twitter:title', title)
  meta('name', 'twitter:description', description)
  meta('name', 'twitter:image', ogImage)

  return { title, tags }
}

// CSS selector that finds the existing element for a tag (or null if it has no identity).
export function tagSelector({ tag, attrs }) {
  if (attrs.property) return `${tag}[property="${attrs.property}"]`
  if (attrs.name) return `${tag}[name="${attrs.name}"]`
  if (attrs.rel) return `${tag}[rel="${attrs.rel}"]`
  return null
}
