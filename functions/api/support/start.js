import { fail, json, openLimits, readJson, readSettings, visitorAddress } from '../../../support/lib/http.js'
import { signChat, visitorCode } from '../../../support/lib/signing.js'
import { getSupportProduct } from '../../../support/products/index.js'

// What the page may say about the device someone writes from.
const WRITING_FROM = ['Windows', 'Macintosh', 'Linux', 'Android', 'iPhone or iPad']

const shortText = (value, max) => (typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, max) : '')

async function passedCheck(token, request, settings) {
  if (typeof token !== 'string' || !token || token.length > 2048) return false
  const response = await fetch(settings.turnstileUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ secret: settings.turnstileSecret, response: token, remoteip: visitorAddress(request) }),
  })
  const result = await response.json()
  return result.success === true
}

/** Starts a chat: checks for bots, counts it against the visitor's day and hands out a signed chat. */
export async function onRequestPost({ request, env }) {
  const settings = readSettings(env)
  if (!settings) return fail('off', 503)
  const body = await readJson(request)
  if (body instanceof Response) return body
  const product = getSupportProduct(body.product)
  if (!product) return fail('bad_request', 400)

  try {
    if (!(await passedCheck(body.check, request, settings))) return fail('check_failed', 403)
    const limits = await openLimits(settings)
    const visitor = await visitorCode(visitorAddress(request), limits.day, settings.turnstileSecret)
    if (!(await limits.startChat(visitor))) return fail('visitor_limit', 429)
    const platform = product.platforms.find((p) => p.id === body.platform)?.label ?? ''
    const chat = {
      product: product.id,
      started: Date.now(),
      details: {
        version: shortText(body.version, 40),
        platform,
        writingFrom: WRITING_FROM.includes(body.writingFrom) ? body.writingFrom : '',
      },
      turns: [],
    }
    return json({ ok: true, chat: await signChat(chat, settings.turnstileSecret) })
  } catch (error) {
    console.error('support start:', error?.message)
    return fail('failed', 502)
  }
}
