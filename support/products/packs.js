// Server side only: what the assistant knows about each product.
import aquaticSentinelGuide from './aquatic-sentinel/guide.json' with { type: 'json' }
import { rules as aquaticSentinelRules } from './aquatic-sentinel/rules.js'
import { getSupportProduct } from './index.js'
import { guideOutline, indexGuide } from '../lib/guide.js'

const contents = {
  'aquatic-sentinel': { guide: aquaticSentinelGuide, rules: aquaticSentinelRules },
}

const ready = new Map()

/** The product, its rules and its guide, or null for a product we do not support. */
export function getPack(id) {
  const product = getSupportProduct(id)
  if (!product || !Object.hasOwn(contents, id)) return null
  if (!ready.has(id)) {
    const { guide, rules } = contents[id]
    ready.set(id, { product, rules, version: guide.version, outline: guideOutline(guide), sections: indexGuide(guide) })
  }
  return ready.get(id)
}
