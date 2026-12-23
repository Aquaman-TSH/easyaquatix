// schema.org JSON-LD builders used by the build-time prerenderer (scripts/seo.mjs).
// Pure functions, no browser APIs. Blog posts and products already emit their own
// BlogPosting / Product markup at runtime, so those are not duplicated here.

import { SITE_URL, SITE_NAME, absoluteUrl, canonicalUrl } from './seo.js'
import { APP_NAME, RELEASES_PAGE_URL, platformLabels } from '../data/downloads.js'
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
    operatingSystem: platformLabels.join(', '),
    // Free during the beta; update when pricing changes.
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    url: canonicalUrl('/downloads'),
    downloadUrl: RELEASES_PAGE_URL,
    screenshot: absoluteUrl('/images/app/dashboard.png'),
    publisher: { '@id': `${SITE_URL}/#organization` },
  }
}
