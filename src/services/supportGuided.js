// Step-by-step help without AI: walks through the checks in support/products/<id>/guided.js.
// Pure functions, tested in scripts/support.test.mjs. Nothing here is sent anywhere until the
// visitor asks the assistant or a person to go on.
//
// A trail is what someone has answered so far: [{ at: 'check/step', choice: 'button' }].

export const ENDS = ['fixed', 'help']

const allChecks = (guided) => [guided.urgent, ...guided.checks]

export const startOf = (check) => `${check.id}/${Object.keys(check.steps)[0]}`

/** The check and step at a place such as "devices-offline/router", or null. */
export function stepAt(guided, at) {
  const [id, name] = at.split('/')
  const check = allChecks(guided).find((c) => c.id === id)
  const step = check?.steps[name]
  return step ? { check, step } : null
}

/** Where a button leads: a place, 'fixed', 'help', or null if there is no such button. */
export function nextAfter(guided, at, choice) {
  const here = stepAt(guided, at)
  const to = here?.step.choices.find(([label]) => label === choice)?.[1]
  if (!to) return null
  return ENDS.includes(to) || to.includes('/') ? to : `${here.check.id}/${to}`
}

/** What someone did and answered, one line for each step. */
export function describeTrail(guided, trail) {
  if (trail.length === 0) return ''
  const lines = trail.map(({ at, choice }) => {
    const { step } = stepAt(guided, at)
    return `- ${step.did ? `${step.did}. ` : ''}${step.ask} ${choice}`
  })
  return `I already went through the step-by-step help “${stepAt(guided, trail[0].at).check.title}”:\n${lines.join('\n')}`
}

/** What the assistant or a person gets to go on with. */
export function handoverFrom(guided, at, trail) {
  const first = trail[0]?.at ?? at
  const { check } = stepAt(guided, first)
  const problem = check === guided.urgent ? (trail[0]?.choice ?? '') : check.title
  return { text: problem && `${problem}.`, tried: describeTrail(guided, trail) }
}

// Kept in this browser for a day, like the chat: many steps mean restarting the computer or
// going to another app, and a phone may then load the page again.
const SAVED = 'support-steps'
const KEEP_MS = 24 * 60 * 60 * 1000

/** The trail of the last 24 hours for this product, or null. A step that is gone since ends it. */
export function loadTrail(product, storage = globalThis.localStorage) {
  try {
    const saved = JSON.parse(storage.getItem(SAVED))
    if (saved?.product !== product.id || !saved.trail.length || Date.now() - saved.at > KEEP_MS) return null
    let place = saved.trail[0].at
    for (const { at, choice } of saved.trail) {
      if (at !== place) return null
      place = nextAfter(product.guided, at, choice)
    }
    return place && !ENDS.includes(place) ? saved.trail : null
  } catch {
    return null
  }
}

export function saveTrail(product, trail, storage = globalThis.localStorage) {
  try {
    if (trail.length) storage.setItem(SAVED, JSON.stringify({ product: product.id, trail, at: Date.now() }))
    else storage.removeItem(SAVED)
  } catch {
    // Storage can be switched off or full. The steps then last as long as the page.
  }
}
