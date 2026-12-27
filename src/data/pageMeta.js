// Single source of truth for page <title>, description and indexing rules.
// Used by the pages (via usePageMeta) and by the build-time SEO generator
// (scripts/seo.mjs), which writes the sitemap and per-page HTML for crawlers.
// Keep this file free of JSX and extensionless relative imports so Node can load it.

import { SITE_NAME } from '../lib/seo.js'
import { ogCardSlugs } from './ogCards.js'

// Static routes. A new <Route> in routes.jsx needs an entry here
// (scripts/seo.test.mjs fails if one is missing).
export const pageMeta = {
  '/': {
    title: 'Easy Aquatix - Smart Aquarium Solutions',
    description: 'Easy Aquatix helps aquarists monitor water parameters, track maintenance, and keep aquatic environments thriving with intelligent software and expert guides.',
  },
  '/shop': {
    title: 'Shop | Easy Aquatix',
    description: 'Explore Easy Aquatix software tools and guides to build and maintain the perfect aquarium.',
  },
  '/blog': {
    title: 'Blog & Resources | Easy Aquatix',
    description: 'Tips, guides, and insights to help you become a better aquarist — water quality, maintenance, smart automation, and more.',
  },
  '/care-guides': {
    title: 'Care Guides | Easy Aquatix',
    description: 'Comprehensive aquarium care guides for every level — cycling, water quality, maintenance, and advanced topics.',
  },
  '/tools': {
    title: 'Aquarium Tools | Easy Aquatix',
    description: 'Free aquarium calculators for water changes, medication dosing, parameter ranges, tank volume, stocking checks, and nitrogen-cycle staging.',
  },
  '/hardware': {
    title: 'Recommended Hardware | Easy Aquatix',
    description: 'The inexpensive aquarium hardware we actually recommend for beginners — digital thermometer, temperature monitor with alarm, submersible heater, and gravel vacuum.',
  },
  '/humor': {
    title: 'Humor | Easy Aquatix',
    description: 'Fishkeeping with a smile — comics, stories, and lighthearted takes on the aquarium hobby.',
  },
  '/downloads': {
    title: 'Download Aquatic Sentinel for Windows, Macintosh, Linux & Android | Easy Aquatix',
    description: 'Download the latest Easy Aquatix software and resources, including Aquatic Sentinel for Windows 10/11, Macintosh (macOS 13+), Linux, and Android, plus the free NetDiagnose network diagnostic tool for Windows 10/11.',
  },
  '/changelog': {
    title: 'Aquatic Sentinel Changelog and Release Notes | Easy Aquatix',
    description: 'What changed in each Aquatic Sentinel release: new features, fixes and improvements, taken straight from the published release notes.',
  },
  '/support': {
    title: 'Support Center | Easy Aquatix',
    description: 'Find answers, get help, and learn how to make the most of Easy Aquatix products. Contact support within 24 hours.',
  },
  '/faq': {
    title: 'FAQ | Easy Aquatix',
    description: 'Answers to common questions about Easy Aquatix and Aquatic Sentinel — getting started, pricing, platforms, smart device support, and support options.',
  },
  '/about': {
    title: 'About Us | Easy Aquatix',
    description: 'Easy Aquatix combines smart technology with expert knowledge to help aquarists maintain healthy, beautiful aquariums.',
  },
  '/contact': {
    title: 'Contact Us | Easy Aquatix',
    description: 'Have a question, feedback, or need support? Contact the Easy Aquatix team — we respond within 24 hours.',
  },
  '/privacy': {
    title: 'Privacy Policy | Easy Aquatix',
    description: 'Easy Aquatix\'s privacy policy — how we collect, use, and protect your information.',
  },
  '/terms': {
    title: 'Terms of Service | Easy Aquatix',
    description: 'The terms of service that govern your use of easyaquatix.com and Easy Aquatix products, including Aquatic Sentinel.',
  },
  '/cart': {
    title: 'Your Cart | Easy Aquatix',
    description: 'Review the items in your Easy Aquatix cart and check out securely with Lemon Squeezy.',
    noindex: true, // transactional page: keep it out of search results and the sitemap
  },
}

export const notFoundMeta = {
  title: 'Page Not Found | Easy Aquatix',
  description: 'The page you are looking for does not exist or has been moved.',
  noindex: true,
}

export const postNotFoundMeta = {
  title: `Post Not Found | ${SITE_NAME}`,
  description: 'The blog post you are looking for does not exist or has been removed.',
  noindex: true,
}

export const productNotFoundMeta = {
  title: `Product Not Found | ${SITE_NAME}`,
  description: 'The product you are looking for does not exist or has been removed.',
  noindex: true,
}

export function getBlogPostMeta(post) {
  return {
    title: `${post.title} | ${SITE_NAME}`,
    description: post.excerpt,
    path: `/blog/${post.slug}`,
    // Generated card if present (scripts/generate-og-images.mjs), else the post's own
    // image (the SEO layer swaps SVGs for the default card).
    image: ogCardSlugs.has(post.slug) ? `/images/og/blog/${post.slug}.jpg` : post.image,
    type: 'article',
    publishedTime: post.date,
    section: post.category,
  }
}

export function getProductMeta(product) {
  return {
    title: `${product.name} | ${SITE_NAME}`,
    description: product.shortDescription,
    path: `/product/${product.slug}`,
    image: product.image,
  }
}
