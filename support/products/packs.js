// Server side only: what the assistant knows about each product.
import aquaticSentinelGuide from './aquatic-sentinel/guide.json' with { type: 'json' }
import { checks as aquaticSentinelChecks } from './aquatic-sentinel/checks.js'
import { evidence as aquaticSentinelEvidence } from './aquatic-sentinel/evidence.js'
import { rules as aquaticSentinelRules } from './aquatic-sentinel/rules.js'
import { getSupportProduct } from './index.js'
import { commonChecks } from '../checks/index.js'
import { guideOutline, indexGuide } from '../lib/guide.js'

const contents = {
  'aquatic-sentinel': {
    guide: aquaticSentinelGuide,
    rules: aquaticSentinelRules,
    checks: aquaticSentinelChecks,
    evidence: aquaticSentinelEvidence,
  },
}

const ready = new Map()

/** The product, its rules, its guide and its checks, or null for a product we do not support. */
export function getPack(id) {
  const product = getSupportProduct(id)
  if (!product || !Object.hasOwn(contents, id)) return null
  if (!ready.has(id)) {
    const { guide, rules, checks, evidence } = contents[id]
    const sections = indexGuide(guide)
    const allChecks = [...checks, ...commonChecks]
    // Checks are opened like sections of the guide. They have no address, so they are not cited.
    for (const check of allChecks) sections.set(check.id, check)
    ready.set(id, {
      product,
      rules,
      evidence,
      version: guide.version,
      outline: guideOutline(guide),
      checkList: allChecks.map((check) => `${check.id} | ${check.title} (${check.topics})`).join('\n'),
      sections,
    })
  }
  return ready.get(id)
}
