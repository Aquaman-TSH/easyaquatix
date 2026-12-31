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
    title: 'Smart Aquarium Software & IoT Monitoring | Easy Aquatix',
    description: 'Free smart aquarium software and fishkeeping guides. Track water quality, connect IoT plugs, lights and sensors, and get alerts before your fish are in trouble.',
  },
  '/shop': {
    title: 'Aquarium Software & Apps | Easy Aquatix',
    description: 'Shop aquarium software from Easy Aquatix, including Aquatic Sentinel, the smart aquarium app for monitoring water, equipment and maintenance. Free in beta.',
  },
  '/blog': {
    title: 'Aquarium Blog: Fishkeeping & Smart Tank Guides | Easy Aquatix',
    description: 'Fishkeeping tips and guides for every level: water quality, cycling, maintenance, aquascaping, smart aquarium automation and more.',
  },
  '/care-guides': {
    title: 'Aquarium Care Guides for Every Level | Easy Aquatix',
    description: 'Step-by-step aquarium care guides: cycling a new fish tank, water quality, maintenance, beginner fish, shrimp, reef and planted tanks.',
  },
  '/smart-aquarium': {
    title: 'What Is a Smart Aquarium? IoT Fish Tank Guide | Easy Aquatix',
    description: 'What a smart aquarium is, how IoT sensors, smart plugs and monitoring software work together on a fish tank, what to connect, and how to start on a budget.',
  },
  '/tools': {
    title: 'Free Aquarium Calculators & Tools | Easy Aquatix',
    description: 'Six free fish tank calculators: tank volume, water changes, fish stocking, water parameters, nitrogen cycle and medication dose. In gallons or liters.',
  },
  '/hardware': {
    title: 'Recommended Aquarium Hardware | Easy Aquatix',
    description: 'The inexpensive aquarium hardware we recommend for beginners: digital thermometer, temperature monitor with alarm, submersible heater and gravel vacuum.',
  },
  '/humor': {
    title: 'Humor | Easy Aquatix',
    description: 'Fishkeeping with a smile — comics, stories, and lighthearted takes on the aquarium hobby.',
  },
  '/downloads': {
    title: 'Download Aquatic Sentinel, Free Aquarium Software | Easy Aquatix',
    description: 'Download free smart aquarium software for Windows 10/11, Macintosh (macOS 13+), Linux and Android. Also here: NetDiagnose, a free network diagnostic tool.',
  },
  '/changelog': {
    title: 'Aquatic Sentinel Changelog and Release Notes | Easy Aquatix',
    description: 'What changed in each Aquatic Sentinel release: new features, fixes and improvements, taken straight from the published release notes.',
  },
  '/support': {
    title: 'Support Center | Easy Aquatix',
    description: 'Get help with Aquatic Sentinel and other Easy Aquatix products. Pick your product, describe the problem, and send it to a person if it needs one.',
  },
  '/faq': {
    title: 'Smart Aquarium & App FAQ | Easy Aquatix',
    description: 'Answers about Aquatic Sentinel and smart aquariums: getting started, pricing, platforms, IoT devices, Home Assistant, remote access and support.',
  },
  '/about': {
    title: 'About Easy Aquatix, Makers of Aquatic Sentinel',
    description: 'Easy Aquatix makes smart aquarium software and guides that help fishkeepers monitor their water and keep healthy, beautiful tanks.',
  },
  '/contact': {
    title: 'Contact Us | Easy Aquatix',
    description: 'Have a question, feedback, or need support? Write to Easy Aquatix.',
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

// Search results cut a title off at about 60 characters, so a long one goes without the site name.
const MAX_TITLE = 60
const withSiteName = (title) => {
  const full = `${title} | ${SITE_NAME}`
  return full.length <= MAX_TITLE ? full : title
}

export function getBlogPostMeta(post) {
  return {
    title: withSiteName(post.title),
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

export function getToolMeta(tool) {
  return {
    title: tool.title,
    description: tool.description,
    path: `/tools/${tool.slug}`,
  }
}

export function getProductMeta(product) {
  return {
    title: `${product.metaTitle ?? product.name} | ${SITE_NAME}`,
    description: product.shortDescription,
    path: `/product/${product.slug}`,
    image: product.image,
  }
}
