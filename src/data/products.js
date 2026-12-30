import { platformSummary } from './downloads.js'

export const products = [
  {
    id: 1,
    name: 'Aquatic Sentinel',
    slug: 'aquatic-sentinel',
    tagline: 'Smart Aquarium Management Software',
    metaTitle: 'Aquatic Sentinel Smart Aquarium Software',
    description: 'Aquatic Sentinel is smart aquarium software that helps you manage every fish tank you own. Track water quality, connect IoT plugs, lights and sensors, automate the routine jobs, and get alerts when something drifts.',
    shortDescription: 'Free smart aquarium software. Track 13 water parameters, control IoT plugs, lights and sensors, and get alerts before a small drift becomes a problem.',
    price: 0.0,
    originalPrice: 69.99,
    category: 'software',
    features: [
      'Real-time water parameter tracking',
      'Customizable alerts and notifications',
      'Smart device control: Tuya / Smart Life, Kasa, Magic Home, Zigbee, ESPHome and more',
      'Automation rules for lights, pumps and other equipment',
      'Home Assistant connection over MQTT',
      'Maintenance scheduling and reminders',
      'Historical data logging and charts',
      'Multi-tank support',
      'Export reports as PDF'
    ],
    image: '/images/shop/dashboard.png',
    imageAlt: 'Aquatic Sentinel smart aquarium dashboard with live water readings',
    images: ['/images/shop/dashboard.png'],
    badge: 'Free Beta',
    featured: true,
    platform: platformSummary,
    lemonSqueezyVariantId: 'YOUR_VARIANT_ID_HERE',
  },
];

export const categories = [
  { id: 'all', name: 'All Products', count: products.length },
  { id: 'software', name: 'Software', count: products.filter(p => p.category === 'software').length },
];

export function getProductBySlug(slug) {
  return products.find(p => p.slug === slug);
}

export function getProductsByCategory(category) {
  if (category === 'all') return products;
  return products.filter(p => p.category === category);
}

export function getFeaturedProducts() {
  return products.filter(p => p.featured);
}
