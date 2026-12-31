// What the three support endpoints share: settings, limits and replies.

import Anthropic from '@anthropic-ai/sdk'
import { Limits } from './limits.js'
import { DEFAULT_MODEL, models } from './models.js'

export const LIMITS = {
  // The page allows 4,000 and may add which label stands for which name.
  questionChars: 5000,
  // Going through a check one step at a time takes many short messages.
  messagesPerChat: 30,
  // Long enough to see whether tonight's schedule works.
  chatHours: 24,
  // What the assistant reads again with every message, so this limits what a chat can cost.
  chatChars: 90_000,
  filesPerChat: 3,
  fileChars: 14_000,
  bodyBytes: 500_000,
}

const DEFAULT_MONTHLY_CAP_USD = 20

/**
 * The assistant's settings, or null while it is off or not fully set up. Every setting has to
 * be there: without the database there is no spending limit, and without Turnstile anyone's
 * script could use it, so a missing one switches the assistant off instead of running without.
 */
export function readSettings(env) {
  if (env.SUPPORT_AGENT !== 'on') return null
  if (!env.ANTHROPIC_API_KEY || !env.TURNSTILE_SITE_KEY || !env.TURNSTILE_SECRET_KEY || !env.SUPPORT_DB) return null
  const model = env.SUPPORT_MODEL || DEFAULT_MODEL
  const cap = env.SUPPORT_MONTHLY_CAP_USD ? Number(env.SUPPORT_MONTHLY_CAP_USD) : DEFAULT_MONTHLY_CAP_USD
  if (!Object.hasOwn(models, model) || !(cap > 0)) {
    console.error('support: SUPPORT_MODEL or SUPPORT_MONTHLY_CAP_USD is not valid, so the assistant is off')
    return null
  }
  return {
    model,
    monthlyCap: Math.round(cap * 1_000_000),
    siteKey: env.TURNSTILE_SITE_KEY,
    turnstileSecret: env.TURNSTILE_SECRET_KEY,
    // For local testing only; both are unset on the live site.
    turnstileUrl: env.TURNSTILE_VERIFY_URL || 'https://challenges.cloudflare.com/turnstile/v0/siteverify',
    anthropicUrl: env.ANTHROPIC_BASE_URL || undefined,
    apiKey: env.ANTHROPIC_API_KEY,
    db: env.SUPPORT_DB,
  }
}

export async function openLimits(settings) {
  const limits = new Limits(settings.db, { monthlyCap: settings.monthlyCap })
  await limits.prepare()
  return limits
}

export const createClient = (settings) =>
  new Anthropic({ apiKey: settings.apiKey, baseURL: settings.anthropicUrl, maxRetries: 1, timeout: 90_000 })

export const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  })

export const fail = (code, status) => json({ ok: false, error: code }, status)

/** The request's JSON, or a Response that explains why not. Only our own pages may call. */
export async function readJson(request) {
  if (request.headers.get('Origin') !== new URL(request.url).origin) return fail('not_allowed', 403)
  if (!(request.headers.get('Content-Type') || '').toLowerCase().includes('application/json')) {
    return fail('bad_request', 415)
  }
  if (Number(request.headers.get('Content-Length') || 0) > LIMITS.bodyBytes) return fail('too_long', 413)
  const text = await request.text()
  if (text.length > LIMITS.bodyBytes) return fail('too_long', 413)
  try {
    const body = JSON.parse(text)
    return body && typeof body === 'object' ? body : fail('bad_request', 400)
  } catch {
    return fail('bad_request', 400)
  }
}

export const visitorAddress = (request) => request.headers.get('CF-Connecting-IP') || 'unknown'
