// The browser's side of the support assistant: talks to /api/support/* and sends a case to a
// person through the same form service as the Contact page.

import { plainAnswer } from './supportAnswer.js'

const FORM_URL = 'https://formspree.io/f/mljrngpr'
const MAX_TRANSCRIPT_CHARS = 8000

export class SupportChatError extends Error {
  constructor(code) {
    super(code)
    this.code = code
  }
}

/** What the visitor reads when something goes wrong. `person` also opens the form. */
export const problems = {
  off: { text: 'The assistant is not available right now. You can send your problem to us below instead.', person: true },
  resting: { text: 'The assistant has reached its limit for now. You can send your problem to us below instead.', person: true },
  visitor_limit: { text: 'You have reached the limit for today. You can send your problem to us below, or come back tomorrow.', person: true },
  check_failed: { text: 'The check that you are a person did not go through. Please wait a moment and try again.' },
  chat_full: { text: 'This chat has reached its length limit. You can send it to us below, or start a new chat.', person: true },
  chat_ended: { text: 'This chat has expired. You can send it to us below, or start a new chat.', person: true },
  declined: { text: 'The assistant could not answer that one. Try putting it another way, or send it to us below.', person: true },
  too_long: { text: 'That message is too long. Please shorten it and try again.' },
  busy: { text: 'The assistant is busy. Please try again in a minute.' },
  failed: { text: 'Something went wrong and no answer came back. Please try again.' },
}

export const problemFor = (code) => problems[code] ?? problems.failed

const post = (path, body) =>
  fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })

async function readError(response) {
  const body = await response.json().catch(() => null)
  return new SupportChatError(body?.error ?? 'failed')
}

export async function getSupportStatus() {
  try {
    const response = await fetch('/api/support/status')
    if (!response.ok) return { available: false }
    return await response.json()
  } catch {
    return { available: false }
  }
}

/** Starts a chat and returns the signed string that stands for it. */
export async function startChat({ product, version, platform, check }) {
  const response = await post('/api/support/start', { product, version, platform, check })
  if (!response.ok) throw await readError(response)
  return (await response.json()).chat
}

/** Splits a stream of text pieces into its lines. */
export function createLineReader(onLine) {
  let rest = ''
  return {
    push(piece) {
      const lines = (rest + piece).split('\n')
      rest = lines.pop()
      lines.filter((line) => line.trim()).forEach(onLine)
    },
    end() {
      if (rest.trim()) onLine(rest)
      rest = ''
    },
  }
}

/** Sends one message. `onReading` gets the titles of the guide sections being read. */
export async function sendMessage({ chat, text, onReading }) {
  const response = await post('/api/support/message', { chat, text })
  if (!response.ok || !response.body) throw await readError(response)
  let result = null
  const lines = createLineReader((line) => {
    const data = JSON.parse(line)
    if (data.reading) onReading(data.reading)
    else result = data
  })
  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    lines.push(decoder.decode(value, { stream: true }))
  }
  lines.end()
  if (!result?.reply) throw new SupportChatError(result?.error ?? 'failed')
  return result
}

// No 0/O or 1/I/L, so it can be read out loud.
const CODE_LETTERS = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'

export function newReference(prefix) {
  const bytes = crypto.getRandomValues(new Uint8Array(5))
  return `${prefix}-${[...bytes].map((byte) => CODE_LETTERS[byte % CODE_LETTERS.length]).join('')}`
}

/** The email that a case becomes. */
export function buildCase({ product, reference, form, messages }) {
  const line = (label, value) => (value.trim() ? `${label}: ${value.trim()}\n` : '')
  let transcript = messages
    .map((m) => `${m.from === 'visitor' ? 'Visitor' : 'Assistant'}: ${m.from === 'visitor' ? m.text : plainAnswer(m.text)}`)
    .join('\n\n')
  if (transcript.length > MAX_TRANSCRIPT_CHARS) {
    transcript = `[earlier messages left out]\n${transcript.slice(-MAX_TRANSCRIPT_CHARS)}`
  }
  return {
    email: form.email.trim(),
    subject: `[Support ${reference}] ${product.name}: ${form.title.trim()}`,
    message:
      `Reference: ${reference}\nProduct: ${product.name}\n${line('Version', form.version)}${line('Running on', form.platform)}` +
      `\nWhat happens:\n${form.problem.trim()}\n` +
      (form.tried.trim() ? `\nAlready tried:\n${form.tried.trim()}\n` : '') +
      (transcript ? `\nChat with the assistant:\n\n${transcript}\n` : ''),
  }
}

export async function sendCase(mail) {
  const response = await post(FORM_URL, mail)
  if (!response.ok) throw new SupportChatError('failed')
}
