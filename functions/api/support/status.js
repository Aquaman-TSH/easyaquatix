import { json, openLimits, readSettings } from '../../../support/lib/http.js'

// Roughly what one careful answer can cost, in millionths of a dollar.
const ONE_ANSWER = 250_000

/** Tells the Support page whether to offer the assistant or go straight to the form. */
export async function onRequestGet({ env }) {
  const settings = readSettings(env)
  if (!settings) return json({ available: false })
  try {
    const limits = await openLimits(settings)
    if (!(await limits.hasBudget(ONE_ANSWER))) return json({ available: false })
    return json({ available: true, siteKey: settings.siteKey })
  } catch (error) {
    console.error('support status:', error?.message)
    return json({ available: false })
  }
}
