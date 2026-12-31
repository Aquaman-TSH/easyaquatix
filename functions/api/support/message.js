import Anthropic from '@anthropic-ai/sdk'
import { SupportError, answerQuestion } from '../../../support/lib/agent.js'
import { LIMITS, createClient, fail, openLimits, readJson, readSettings, visitorAddress } from '../../../support/lib/http.js'
import { openChat, signChat, visitorCode } from '../../../support/lib/signing.js'
import { getPack } from '../../../support/products/packs.js'

function errorCode(error) {
  if (error instanceof SupportError) return error.code
  if (error instanceof Anthropic.RateLimitError) return 'busy'
  if (error instanceof Anthropic.APIError && error.status >= 500) return 'busy'
  return 'failed'
}

const FILE_KINDS = ['log', 'report', 'text']

/** The extract of a file that the visitor added, null without one, or a Response if it is not right. */
function readFile(file, turns) {
  if (file === undefined || file === null) return null
  if (!FILE_KINDS.includes(file.kind) || typeof file.text !== 'string' || !file.text.trim()) return fail('bad_request', 400)
  if (file.text.length > LIMITS.fileChars) return fail('too_long', 413)
  if (turns.filter((turn) => turn.file).length >= LIMITS.filesPerChat) return fail('too_many_files', 429)
  return { kind: file.kind, text: file.text }
}

const sizeOf = (turns) =>
  turns.reduce((sum, turn) => sum + turn.question.length + turn.answer.length + (turn.file?.text.length ?? 0), 0)

/**
 * Answers one message. The reply is a stream of JSON lines, because reading the guide and
 * thinking takes a while: any number of {"reading": [...]}, then one {"reply": ...} or
 * {"error": code}. What people write is never logged.
 */
export async function onRequestPost({ request, env, waitUntil }) {
  const settings = readSettings(env)
  if (!settings) return fail('off', 503)
  const body = await readJson(request)
  if (body instanceof Response) return body

  const question = typeof body.text === 'string' ? body.text.trim() : ''
  if (!question) return fail('bad_request', 400)
  if (question.length > LIMITS.questionChars) return fail('too_long', 413)
  const chat = await openChat(body.chat, settings.turnstileSecret)
  const pack = chat && getPack(chat.product)
  if (!pack) return fail('bad_request', 400)
  if (Date.now() - chat.started > LIMITS.chatHours * 60 * 60 * 1000) return fail('chat_ended', 410)
  if (chat.turns.length >= LIMITS.messagesPerChat || sizeOf(chat.turns) > LIMITS.chatChars) return fail('chat_full', 429)
  const file = readFile(body.file, chat.turns)
  if (file instanceof Response) return file

  let limits
  try {
    limits = await openLimits(settings)
    const visitor = await visitorCode(visitorAddress(request), limits.day, settings.turnstileSecret)
    if (!(await limits.countMessage(visitor))) return fail('visitor_limit', 429)
  } catch (error) {
    console.error('support message:', error?.message)
    return fail('failed', 502)
  }

  const { readable, writable } = new TransformStream()
  const writer = writable.getWriter()
  const encoder = new TextEncoder()
  // The visitor may close the page at any moment; the cost still has to be written down.
  const send = (line) => writer.write(encoder.encode(`${JSON.stringify(line)}\n`)).catch(() => {})

  const work = async () => {
    try {
      const answer = await answerQuestion({
        client: createClient(settings),
        limits,
        model: settings.model,
        pack,
        details: chat.details,
        turns: chat.turns,
        question,
        file,
        onStep: send,
      })
      chat.turns.push({ question, answer: answer.text, sections: answer.sections, ...(file && { file }) })
      await send({
        reply: { text: answer.text, links: answer.links, urls: answer.urls, choices: answer.choices, fields: answer.fields, case: answer.case },
        chat: await signChat(chat, settings.turnstileSecret),
        left: LIMITS.messagesPerChat - chat.turns.length,
      })
    } catch (error) {
      const code = errorCode(error)
      if (code === 'failed') console.error('support message:', error?.name, error?.status ?? '')
      await send({ error: code })
    } finally {
      await writer.close().catch(() => {})
    }
  }
  waitUntil(work())

  return new Response(readable, {
    headers: { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store' },
  })
}
