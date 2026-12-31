// The browser's side of the support assistant: talks to /api/support/* and sends a case to a
// person through the same form service as the Contact page.

import { plainAnswer } from './supportAnswer.js'
import { restoreNames } from './supportLog.js'

const FORM_URL = 'https://formspree.io/f/mljrngpr'
const MAX_TRANSCRIPT_CHARS = 12000
const MAX_EXTRACT_CHARS = 8000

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
  too_many_files: { text: 'This chat already has three files. Please describe the rest, or send it to us below.', person: true },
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
export async function startChat({ product, version, platform, writingFrom, check }) {
  const response = await post('/api/support/start', { product, version, platform, writingFrom, check })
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

/** Sends one message. `file` is the extract of a file: { kind, text }. `onReading` gets the titles of what is being read. */
export async function sendMessage({ chat, text, file, onReading }) {
  const response = await post('/api/support/message', { chat, text, file })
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

/** What a person gets of a file: the extract, and what its labels stand for. */
export function forPerson(text, names = {}) {
  const extract = text.slice(0, MAX_EXTRACT_CHARS)
  const key = Object.entries(names).filter(([made]) => !made.startsWith('net-') && new RegExp(`\\b${made}\\b`).test(extract))
  return { extract, names: key.map(([made, name]) => `${made} = ${name}`).join('\n') }
}

/** The email that a case becomes. `file` is the last extract that was added, `names` what its labels mean. */
export function buildCase({ product, reference, form, messages, file, names = {} }) {
  const line = (label, value) => (value.trim() ? `${label}: ${value.trim()}\n` : '')
  const part = (title, value) => (value?.trim() ? `\n${title}:\n${value.trim()}\n` : '')
  let transcript = messages
    .map((m) => `${m.from === 'visitor' ? 'Visitor' : 'Assistant'}: ${restoreNames(m.from === 'visitor' ? m.text : plainAnswer(m.text), names)}${m.tried ? `\n${m.tried}` : ''}`)
    .join('\n\n')
  if (transcript.length > MAX_TRANSCRIPT_CHARS) {
    transcript = `[earlier messages left out]\n${transcript.slice(-MAX_TRANSCRIPT_CHARS)}`
  }
  const extract = forPerson(file?.text ?? '', names)
  return {
    email: form.email.trim(),
    subject: `[Support ${reference}] ${product.name}: ${form.title.trim()}`,
    message:
      `Reference: ${reference}\nProduct: ${product.name}\n${line('Version', form.version)}${line('Running on', form.platform)}` +
      part('What happens', form.problem) +
      part('Already tried', form.tried) +
      part('What the assistant found', form.findings) +
      part('Chat with the assistant', transcript) +
      part(`Extract of their ${file?.kind === 'report' ? 'support report' : 'file'}`, extract.extract) +
      part('Names in the extract', extract.names),
  }
}

export async function sendCase(mail) {
  const response = await post(FORM_URL, mail)
  if (!response.ok) throw new SupportChatError('failed')
}

// The chat is kept in this browser for a day, because fixing something often means restarting
// the computer. Nothing here is on our server.
const SAVED = 'support-chat'
const KEEP_MS = 24 * 60 * 60 * 1000

/** The chat of the last 24 hours in this browser, or null. */
export function loadChat(storage = globalThis.localStorage) {
  try {
    const saved = JSON.parse(storage.getItem(SAVED))
    if (saved?.v === 1 && saved.messages?.length && Date.now() - saved.startedAt < KEEP_MS) return saved
    storage.removeItem(SAVED)
  } catch {
    // Storage can be switched off or full. The chat then lasts as long as the page.
  }
  return null
}

export function saveChat(chat, storage = globalThis.localStorage) {
  try {
    if (chat) storage.setItem(SAVED, JSON.stringify({ v: 1, ...chat }))
    else storage.removeItem(SAVED)
  } catch {
    // See loadChat.
  }
}

/** The kind of device the page is open on, as the server knows it. */
export function writingFrom(nav = globalThis.navigator) {
  const agent = nav?.userAgent ?? ''
  if (/iPhone|iPad|iPod/.test(agent) || (/Macintosh/.test(agent) && nav.maxTouchPoints > 1)) return 'iPhone or iPad'
  if (/Android/.test(agent)) return 'Android'
  if (/Windows/.test(agent)) return 'Windows'
  if (/Macintosh/.test(agent)) return 'Macintosh'
  return /Linux|X11/.test(agent) ? 'Linux' : ''
}
