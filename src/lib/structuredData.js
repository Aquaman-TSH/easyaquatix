// schema.org JSON-LD builders used by the build-time prerenderer (scripts/seo.mjs).
// and by the pages themselves. Pure functions, no browser APIs. blogPostingLd and productLd
// are rendered by BlogPost.jsx and ProductDetail.jsx, so scripts/seo.mjs must not add them again.

import { SITE_URL, SITE_NAME, absoluteUrl, canonicalUrl, resolveOgImage } from './seo.js'
import { APP_NAME, APP_SITE_URL, RELEASES_PAGE_URL, platformLabels } from '../data/downloads.js'
import { getBlogPostMeta } from '../data/pageMeta.js'
import { products } from '../data/products.js'

export function organizationLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': `${SITE_URL}/#organization`,
    name: SITE_NAME,
    url: `${SITE_URL}/`,
    logo: absoluteUrl('/images/logo/easyaquatix-logo.png'),
  }
}

export function websiteLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${SITE_URL}/#website`,
    name: SITE_NAME,
    url: `${SITE_URL}/`,
    publisher: { '@id': `${SITE_URL}/#organization` },
  }
}

// crumbs: [{ name, path }] from the top of the site down to the current page.
export function breadcrumbLd(crumbs) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((crumb, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: crumb.name,
      item: canonicalUrl(crumb.path),
    })),
  }
}

export function blogPostingLd(post) {
  const url = canonicalUrl(`/blog/${post.slug}`)
  return {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.excerpt,
    // Search engines want a raster image, so this is the share card, not the post's SVG.
    image: absoluteUrl(resolveOgImage(getBlogPostMeta(post).image)),
    datePublished: post.date,
    url,
    mainEntityOfPage: url,
    keywords: post.tags?.join(', '),
    author: { '@type': 'Organization', name: SITE_NAME, url: `${SITE_URL}/` },
    publisher: { '@id': `${SITE_URL}/#organization`, '@type': 'Organization', name: SITE_NAME },
  }
}

export function calculatorLd(tool) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: tool.name,
    description: tool.description,
    url: canonicalUrl(`/tools/${tool.slug}`),
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Any',
    isAccessibleForFree: true,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    publisher: { '@id': `${SITE_URL}/#organization`, '@type': 'Organization', name: SITE_NAME },
  }
}

export function productLd(product) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    image: absoluteUrl(product.image),
    description: product.description,
    url: canonicalUrl(`/product/${product.slug}`),
    brand: { '@type': 'Brand', name: SITE_NAME },
    offers: {
      '@type': 'Offer',
      price: product.price,
      priceCurrency: 'USD',
      availability: 'https://schema.org/InStock',
      url: canonicalUrl(`/product/${product.slug}`),
    },
  }
}

// The downloadable app, for the Downloads page. Deliberately has no aggregateRating:
// only add one if it comes from reviews that can be verified.
export function softwareApplicationLd() {
  const product = products[0]
  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: APP_NAME,
    description: product.shortDescription,
    applicationCategory: 'LifestyleApplication',
    applicationSubCategory: 'Smart aquarium monitoring and automation',
    operatingSystem: platformLabels.join(', '),
    // Free during the beta; update when pricing changes.
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    url: canonicalUrl('/downloads'),
    sameAs: `${APP_SITE_URL}/`,
    downloadUrl: RELEASES_PAGE_URL,
    screenshot: absoluteUrl('/images/app/dashboard.png'),
    publisher: { '@id': `${SITE_URL}/#organization` },
  }
}
