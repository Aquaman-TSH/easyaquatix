import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { answerQuestion, checkLinks, requestFor, SupportError } from '../support/lib/agent.js'
import { buildGuide, githubAnchor, splitFile } from '../support/lib/guide.js'
import { readSettings } from '../support/lib/http.js'
import { Limits, VISITOR_LIMITS } from '../support/lib/limits.js'
import { costOf, models, worstCaseCost } from '../support/lib/models.js'
import { openChat, signChat, visitorCode } from '../support/lib/signing.js'
import { products } from '../support/products/index.js'
import { getPack } from '../support/products/packs.js'
import { parseAnswer, parseInline, plainAnswer } from '../src/services/supportAnswer.js'
import { buildCase, createLineReader, newReference, problems } from '../src/services/supportChat.js'
import { onRequestGet as getStatus } from '../functions/api/support/status.js'
import { onRequestPost as postStart } from '../functions/api/support/start.js'
import { onRequestPost as postMessage } from '../functions/api/support/message.js'

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')
const SECRET = 'test-secret'
const ORIGIN = 'https://easyaquatix.com'

/** The part of Cloudflare's D1 that we use, on a real SQLite database in memory. */
function fakeD1() {
  const db = new DatabaseSync(':memory:')
  const statement = (sql, args = []) => ({
    bind: (...values) => statement(sql, values),
    run: async () => db.prepare(sql).run(...args),
    first: async () => db.prepare(sql).get(...args) ?? null,
    all: async () => ({ results: db.prepare(sql).all(...args) }),
  })
  return { prepare: (sql) => statement(sql) }
}

async function newLimits({ monthlyCap = 20_000_000, now, db = fakeD1() } = {}) {
  const limits = new Limits(db, { monthlyCap, now })
  await limits.prepare()
  return limits
}

const spent = async (limits) => {
  const { results } = await limits.db.prepare("SELECT key, value FROM support_counters WHERE key LIKE 'spend:%'").all()
  return Object.fromEntries(results.map((r) => [r.key.length === 13 ? 'month' : 'day', r.value]))
}

const usage = { input_tokens: 1000, output_tokens: 200, cache_read_input_tokens: 8000, cache_creation_input_tokens: 0 }
const says = (text) => ({ model: 'claude-opus-5-6', stop_reason: 'end_turn', usage, content: [{ type: 'thinking', thinking: '', signature: 'x' }, { type: 'text', text }] })
const uses = (name, input, id = 'tool_1') => ({ model: 'claude-opus-5-6', stop_reason: 'tool_use', usage, content: [{ type: 'tool_use', id, name, input }] })

/** An AI that gives the scripted replies and remembers what it was asked. */
function fakeClient(...replies) {
  const requests = []
  return {
    requests,
    beta: {
      messages: {
        create: async (request) => {
          requests.push(structuredClone(request))
          const reply = replies.shift()
          if (reply instanceof Error) throw reply
          return reply
        },
      },
    },
  }
}

const pack = getPack('aquatic-sentinel')
const ask = async (client, extra = {}) =>
  answerQuestion({ client, limits: await newLimits(), model: 'claude-opus-5-6', pack, details: {}, turns: [], question: 'Help', ...extra })

// ---------------------------------------------------------------- the guide

test('heading anchors match the ones GitHub makes', () => {
  assert.equal(githubAnchor('Problems & Diseases'), 'problems--diseases')
  assert.equal(githubAnchor('Local or cloud?'), 'local-or-cloud')
  assert.equal(githubAnchor("12. If something isn't right"), '12-if-something-isnt-right')
  assert.equal(githubAnchor('**Bold** and `code`'), 'bold-and-code')
})

test('a manual page splits at its headings, without navigation, pictures or headings inside code', () => {
  const page = ['# 9. Devices', 'Intro.', '![pic](images/a.png)', '**In this chapter:** [Lights](#lights)', '---', '## Lights', 'Bright.', '```', '## not a heading', '```', '## Lights', 'Again.', '← [8](08.md)'].join('\n')
  const { sections } = splitFile('manual/09-devices.md', page, 'https://x')
  assert.deepEqual(sections.map((s) => s.id), ['09-devices', '09-devices#lights', '09-devices#lights-1'])
  assert.equal(sections[0].text, 'Intro.')
  assert.match(sections[1].text, /## not a heading/)
  assert.equal(sections[2].text, 'Again.')
  assert.equal(sections[1].url, 'https://x/manual/09-devices.md#lights')
})

test('links between manual pages become section ids, also when they point inside a section', () => {
  const { guide, broken } = buildGuide({
    version: '1',
    baseUrl: 'https://x',
    files: [
      { file: 'manual/01-a.md', markdown: '# A\nSee [the plug](02-b.md#small) and [nowhere](02-b.md#gone) and [site](https://s.example).' },
      { file: 'manual/02-b.md', markdown: '# B\nIntro\n## Big\nText\n### Small\nMore' },
    ],
  })
  assert.equal(guide.chapters[0].sections[0].text, 'See the plug [[02-b#big]] and nowhere and site (https://s.example).')
  assert.deepEqual(broken, ['01-a -> 02-b.md#gone'])
})

test('every product is complete: guide, rules, icon, and trial questions that point at real sections', async () => {
  for (const product of products) {
    const own = getPack(product.id)
    assert.ok(own, `${product.id} is in packs.js`)
    assert.ok(own.sections.size > 20, `${product.id} has a real guide`)
    assert.ok(own.rules.length > 200)
    assert.ok(existsSync(new URL(`../public${product.icon}`, import.meta.url)), product.icon)
    assert.match(product.casePrefix, /^[A-Z]{2,4}$/)
    const { questions } = await import(`../support/products/${product.id}/questions.js`)
    assert.ok(questions.length >= 5)
    for (const { ask: question, sections } of questions) {
      for (const id of sections) assert.ok(own.sections.has(id), `"${question}" points at ${id}`)
    }
  }
})

test('the guide holds nothing but public addresses, and the browser never gets it', () => {
  const guide = read('support/products/aquatic-sentinel/guide.json')
  for (const section of pack.sections.values()) {
    assert.match(section.url, /^https:\/\/github\.com\/Aquaman-TSH\/aquasentinel-releases\/blob\/main\//)
  }
  assert.doesNotMatch(guide, /AS-Code|C:\\\\Dev/)
  for (const file of ['src/components/support/HelpDesk.jsx', 'support/products/index.js', 'support/products/aquatic-sentinel/product.js']) {
    assert.doesNotMatch(read(file), /import[^\n]*(packs|rules|guide\.json|lib\/)/, `${file} stays small`)
  }
})

// ---------------------------------------------------------------- the assistant

test('the instructions are the same for every visitor, so they can be cached', () => {
  const first = requestFor({ model: 'claude-opus-5-6', pack, messages: [], lastCall: false })
  const second = requestFor({ model: 'claude-opus-5-6', pack, messages: [{ role: 'user', content: 'x' }], lastCall: true })
  assert.deepEqual(first.system, second.system)
  assert.deepEqual(first.tools, second.tools)
  assert.deepEqual(first.system[0].cache_control, { type: 'ephemeral' })
  assert.match(first.system[0].text, /20-troubleshooting#devices \| Devices/)
})

test('it can only read the guide and fill in a form', () => {
  const { tools } = requestFor({ model: 'claude-opus-5-6', pack, messages: [], lastCall: false })
  assert.deepEqual(tools.map((t) => t.name).sort(), ['open_guide_sections', 'prepare_case'])
})

test('it opens the sections it asks for and answers with links to them', async () => {
  const client = fakeClient(
    uses('open_guide_sections', { ids: ['20-troubleshooting#devices', 'made-up#section'] }),
    says('1. Check the power. [[20-troubleshooting#devices]]\n2. Look [[made-up#section]] here.')
  )
  const steps = []
  const answer = await ask(client, { onStep: (s) => steps.push(s) })
  const [result, reminder] = client.requests[1].messages.at(-1).content
  assert.match(reminder.text, /seen nothing you wrote before this/)
  assert.match(result.content, /A device shows offline/)
  assert.match(result.content, /No such section: made-up#section/)
  assert.equal(answer.text, '1. Check the power. [[20-troubleshooting#devices]]\n2. Look here.')
  assert.deepEqual(Object.keys(answer.links), ['20-troubleshooting#devices'])
  assert.deepEqual(answer.sections, ['20-troubleshooting#devices'])
  assert.deepEqual(steps, [{ reading: ['Devices'] }])
})

test('an address is a link only if the guide has it', () => {
  const { urls } = checkLinks('Go to https://discord.gg/AhDD86t4m2, not https://evil.example/login.', pack)
  assert.deepEqual(urls, ['https://discord.gg/AhDD86t4m2'])
})

test('a case comes back filled in for the visitor to send', async () => {
  const input = { title: 'Timer', problem: 'Never fires', tried: 'Restarted', version: '3.85.2', platform: 5, extra: 'x' }
  const answer = await ask(fakeClient(uses('prepare_case', input), says('Please check it and press Send.')))
  assert.deepEqual(answer.case, { title: 'Timer', problem: 'Never fires', tried: 'Restarted', version: '3.85.2', platform: '' })
})

test('it stops after four calls, and the last one may not use tools', async () => {
  const again = () => uses('open_guide_sections', { ids: ['02-dashboard'] })
  const client = fakeClient(again(), again(), again(), says('Done.'))
  await ask(client)
  assert.deepEqual(client.requests.map((r) => r.tool_choice.type), ['auto', 'auto', 'auto', 'none'])
})

test('a declined or empty reply is an error, never a blank answer', async () => {
  await assert.rejects(ask(fakeClient({ ...says(''), stop_reason: 'refusal' })), { code: 'declined' })
  await assert.rejects(ask(fakeClient(says('  '))), { code: 'failed' })
})

test('earlier turns are sent as plain text with the sections that were read', async () => {
  const client = fakeClient(says('Ok.'))
  await ask(client, {
    details: { version: '3.85.2', platform: 'Windows' },
    turns: [{ question: 'First', answer: 'Answer', sections: ['02-dashboard'] }],
    question: 'Second',
  })
  const { messages } = client.requests[0]
  assert.match(messages[0].content, /version 3\.85\.2, running on Windows[\s\S]*First$/)
  assert.deepEqual(messages[1], { role: 'assistant', content: 'Answer' })
  assert.match(messages[2].content[0].text, /already opened[\s\S]*section id="02-dashboard"/)
  assert.equal(messages[2].content[1].text, 'Second')
})

// ---------------------------------------------------------------- money and limits

test('costs follow the price list, and a fallback answer is counted at its own price', () => {
  assert.equal(costOf(says('x')), 1000 * 4 + 200 * 20 + 8000 * 0.2)
  const iterations = [
    { type: 'message', model: 'claude-opus-5-6', input_tokens: 100, output_tokens: 0 },
    { type: 'fallback_message', model: 'some-older-model', input_tokens: 100, output_tokens: 10 },
  ]
  assert.equal(costOf({ model: 'some-older-model', usage: { iterations } }), 400 + 500 + 250)
})

test('money is set aside before the call and corrected to the real cost after it', async () => {
  const limits = await newLimits()
  await ask(fakeClient(says('Ok.')), { limits })
  assert.deepEqual(await spent(limits), { month: 9600, day: 9600 })
})

test('no call is made once the cap could be passed', async () => {
  const limits = await newLimits({ monthlyCap: 1000 })
  const client = fakeClient(says('Ok.'))
  await assert.rejects(ask(client, { limits }), (error) => error instanceof SupportError && error.code === 'resting')
  assert.equal(client.requests.length, 0)
  assert.deepEqual(await spent(limits), {})
})

test('a day may use a quarter of the month, and a refused day does not count against the month', async () => {
  const limits = await newLimits({ monthlyCap: 400 })
  assert.equal(await limits.reserve(100), true)
  assert.equal(await limits.reserve(1), false)
  assert.deepEqual(await spent(limits), { month: 100, day: 100 })
  assert.equal(await limits.hasBudget(1), false)
})

test('an error answer gives the money back; a lost connection keeps it aside', async () => {
  const refused = Object.assign(new Error('overloaded'), { status: 529 })
  const limits = await newLimits()
  await assert.rejects(ask(fakeClient(refused), { limits }))
  assert.deepEqual(await spent(limits), { month: 0, day: 0 })
  await assert.rejects(ask(fakeClient(new Error('socket closed')), { limits }))
  assert.ok((await spent(limits)).month > 0)
})

test('messages at the same moment cannot pass the cap together', async () => {
  const limits = await newLimits({ monthlyCap: 4000 })
  const results = await Promise.all(Array.from({ length: 20 }, () => limits.reserve(300)))
  assert.equal(results.filter(Boolean).length, 3)
})

test('a visitor gets a limited number of chats and messages a day, and starts fresh the next day', async () => {
  const db = fakeD1()
  const now = Date.UTC(2027, 0, 1, 12)
  const today = await newLimits({ db, now })
  for (let i = 0; i < VISITOR_LIMITS.chatsPerDay; i += 1) assert.equal(await today.startChat('v'), true)
  assert.equal(await today.startChat('v'), false)
  assert.equal(await today.startChat('someone-else'), true)
  const later = await newLimits({ db, now: now + 4 * 24 * 60 * 60 * 1000 })
  assert.equal(await later.startChat('v'), true)
  const { results } = await db.prepare("SELECT key FROM support_counters WHERE key LIKE 'chats:2027-01-01%'").all()
  assert.deepEqual(results, [], 'old counts are deleted')
})

test('the worst case is above what a normal answer costs on every model', () => {
  for (const model of Object.keys(models)) {
    const request = requestFor({ model, pack, messages: [{ role: 'user', content: 'x'.repeat(4000) }], lastCall: false })
    const characters = JSON.stringify(request).length
    const price = models[model]
    const likely = (characters / 4) * price.cacheWrite + 1500 * price.output
    assert.ok(worstCaseCost(model, characters, request.max_tokens) > likely, model)
  }
})

// ---------------------------------------------------------------- the signed chat

test('a chat survives the round trip, and any change to it is noticed', async () => {
  const chat = { product: 'aquatic-sentinel', turns: [{ question: 'Größe 🐠', answer: 'ok', sections: [] }] }
  const signed = await signChat(chat, SECRET)
  assert.deepEqual(await openChat(signed, SECRET), chat)
  const [, signature] = signed.split('.')
  const forged = `${Buffer.from(JSON.stringify({ ...chat, turns: [] })).toString('base64url')}.${signature}`
  for (const bad of [forged, `${signed}x`, signed.slice(0, -4), 'a.b', '', null, 5]) assert.equal(await openChat(bad, SECRET), null)
  assert.equal(await openChat(signed, 'another-secret'), null)
})

test('a visitor code hides the address, changes daily and treats one IPv6 network as one visitor', async () => {
  const code = await visitorCode('203.0.113.7', '2027-01-01', SECRET)
  assert.doesNotMatch(code, /203/)
  assert.notEqual(code, await visitorCode('203.0.113.7', '2027-01-02', SECRET))
  assert.notEqual(code, await visitorCode('203.0.113.8', '2027-01-01', SECRET))
  const v6 = (ip) => visitorCode(ip, '2027-01-01', SECRET)
  assert.equal(await v6('2001:db8:1:2::5'), await v6('2001:0db8:1:2:aaaa:bbbb:cccc:dddd'))
  assert.notEqual(await v6('2001:db8:1:2::5'), await v6('2001:db8:1:3::5'))
})

// ---------------------------------------------------------------- the endpoints

const fullEnv = (extra) => ({
  SUPPORT_AGENT: 'on',
  ANTHROPIC_API_KEY: 'key',
  TURNSTILE_SITE_KEY: 'site',
  TURNSTILE_SECRET_KEY: SECRET,
  SUPPORT_DB: fakeD1(),
  ...extra,
})

const post = (path, body, headers = {}) =>
  new Request(`${ORIGIN}/api/support/${path}`, {
    method: 'POST',
    headers: { Origin: ORIGIN, 'Content-Type': 'application/json', 'CF-Connecting-IP': '203.0.113.7', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  })

async function withFetch(handler, run) {
  const real = globalThis.fetch
  globalThis.fetch = handler
  try {
    return await run()
  } finally {
    globalThis.fetch = real
  }
}

test('the assistant stays off unless it is switched on and every setting is there', async () => {
  assert.ok(readSettings(fullEnv()))
  for (const name of ['SUPPORT_AGENT', 'ANTHROPIC_API_KEY', 'TURNSTILE_SITE_KEY', 'TURNSTILE_SECRET_KEY', 'SUPPORT_DB']) {
    assert.equal(readSettings(fullEnv({ [name]: undefined })), null, name)
  }
  assert.equal(readSettings(fullEnv({ SUPPORT_AGENT: 'off' })), null)
  const quiet = console.error
  console.error = () => {}
  assert.equal(readSettings(fullEnv({ SUPPORT_MODEL: 'nonsense' })), null)
  assert.equal(readSettings(fullEnv({ SUPPORT_MONTHLY_CAP_USD: 'lots' })), null)
  console.error = quiet
  assert.equal(readSettings(fullEnv({ SUPPORT_MONTHLY_CAP_USD: '5' })).monthlyCap, 5_000_000)

  assert.deepEqual(await (await getStatus({ env: {} })).json(), { available: false })
  assert.deepEqual(await (await getStatus({ env: fullEnv() })).json(), { available: true, siteKey: 'site' })
  assert.deepEqual(await (await getStatus({ env: fullEnv({ SUPPORT_MONTHLY_CAP_USD: '0.01' }) })).json(), { available: false })
  assert.equal((await postStart({ request: post('start', {}), env: {} })).status, 503)
})

test('starting a chat needs our own page, a known product and a passed check', async () => {
  const env = fullEnv()
  const start = (body, headers) => postStart({ request: post('start', body, headers), env })
  const good = { product: 'aquatic-sentinel', check: 'token', version: ' 3.85.2 ', platform: 'windows' }
  await withFetch(async () => Response.json({ success: false }), async () => {
    assert.equal((await start(good, { Origin: 'https://other.example' })).status, 403)
    assert.equal((await start(good, { 'Content-Type': 'text/plain' })).status, 415)
    assert.equal((await start('{broken')).status, 400)
    assert.equal((await start({ ...good, product: 'constructor' })).status, 400)
    assert.deepEqual(await (await start(good)).json(), { ok: false, error: 'check_failed' })
  })
  await withFetch(async () => Response.json({ success: true }), async () => {
    const chat = await openChat((await (await start(good)).json()).chat, SECRET)
    assert.deepEqual(chat.details, { version: '3.85.2', platform: 'Windows' })
    for (let i = 1; i < VISITOR_LIMITS.chatsPerDay; i += 1) assert.equal((await start(good)).status, 200)
    assert.equal((await start(good)).status, 429)
  })
})

test('a message is answered as lines of JSON, and the new chat remembers it', async () => {
  const env = fullEnv()
  const replies = [uses('open_guide_sections', { ids: ['02-dashboard'] }), says('Try **this**. [[02-dashboard]]')]
  const chat = await signChat({ product: 'aquatic-sentinel', started: Date.now(), details: {}, turns: [] }, SECRET)
  const sent = []
  await withFetch(
    async (url, init) => {
      sent.push({ url: String(url), headers: new Headers(init.headers) })
      return Response.json({ id: 'msg', type: 'message', role: 'assistant', ...replies.shift() })
    },
    async () => {
      let work
      const response = await postMessage({ request: post('message', { chat, text: 'Hi' }), env, waitUntil: (p) => { work = p } })
      const lines = (await response.text()).trim().split('\n').map((line) => JSON.parse(line))
      await work
      assert.equal(lines.length, 2)
      assert.equal(lines[0].reading.length, 1)
      assert.equal(lines[1].reply.text, 'Try **this**. [[02-dashboard]]')
      assert.equal(lines[1].left, 14)
      const next = await openChat(lines[1].chat, SECRET)
      assert.deepEqual(next.turns, [{ question: 'Hi', answer: 'Try **this**. [[02-dashboard]]', sections: ['02-dashboard'] }])
    }
  )
  assert.match(sent[0].url, /^https:\/\/api\.anthropic\.com\/v1\/messages/)
  assert.match(sent[0].headers.get('anthropic-beta'), /server-side-fallback/)
})

test('a message is refused when the chat is forged, old, full or the text is too long', async () => {
  const env = fullEnv()
  const send = async (chat, text = 'Hi') => {
    const signed = typeof chat === 'string' ? chat : await signChat({ product: 'aquatic-sentinel', started: Date.now(), details: {}, turns: [], ...chat }, SECRET)
    const response = await postMessage({ request: post('message', { chat: signed, text }), env, waitUntil: () => assert.fail('no work') })
    return [response.status, (await response.json()).error]
  }
  assert.deepEqual(await send('forged.chat'), [400, 'bad_request'])
  assert.deepEqual(await send({ product: 'nope' }), [400, 'bad_request'])
  assert.deepEqual(await send({}, '   '), [400, 'bad_request'])
  assert.deepEqual(await send({}, 'x'.repeat(4001)), [413, 'too_long'])
  assert.deepEqual(await send({ started: Date.now() - 7 * 60 * 60 * 1000 }), [410, 'chat_ended'])
  assert.deepEqual(await send({ turns: Array(15).fill({ question: 'q', answer: 'a', sections: [] }) }), [429, 'chat_full'])
})

test('nothing a visitor writes is logged', () => {
  for (const file of ['functions/api/support/message.js', 'functions/api/support/start.js', 'support/lib/agent.js']) {
    for (const [call] of read(file).matchAll(/console\.\w+\([^\n]*/g)) assert.doesNotMatch(call, /question|body|chat|text|turns/, call)
  }
})

test('every error the server can send has words for the visitor', () => {
  const files = ['functions/api/support/message.js', 'functions/api/support/start.js', 'support/lib/agent.js', 'support/lib/http.js']
  const codes = files.flatMap((f) => [...read(f).matchAll(/(?:fail|SupportError)\('(\w+)'|return '(\w+)'/g)].map((m) => m[1] ?? m[2]))
  const ownMistakes = ['bad_request', 'not_allowed'] // our page never causes these; they show the general text
  for (const code of new Set(codes)) if (!ownMistakes.includes(code)) assert.ok(problems[code], code)
})

// ---------------------------------------------------------------- the page

test('a reply becomes paragraphs and lists, never HTML', () => {
  const known = { links: { 'a#b': { title: 'Lights', url: 'https://x/a#b' } }, urls: ['https://ok.example/x'] }
  const blocks = parseAnswer('Do this:\n\n1. Press **Save**. [[a#b]]\n   - then wait\n\n2. Look at <img src=x onerror=alert(1)>\n\nDone.', known)
  assert.deepEqual(blocks.map((b) => b.type), ['p', 'ol', 'p'])
  assert.equal(blocks[1].items.length, 2)
  assert.deepEqual(blocks[1].items[0].lines[0].map((t) => t.type), ['text', 'bold', 'text', 'guide'])
  assert.equal(blocks[1].items[0].items.length, 1)
  assert.deepEqual(blocks[1].items[1].lines[0], [{ type: 'text', text: 'Look at <img src=x onerror=alert(1)>' }])
  assert.doesNotMatch(read('src/components/support/AnswerText.jsx'), /dangerouslySetInnerHTML/)
})

test('a numbered list keeps counting after a paragraph in between', () => {
  const blocks = parseAnswer('1. One\n\nNote.\n\n2. Two', {})
  assert.deepEqual(blocks.map((b) => [b.type, b.start]), [['ol', 1], ['p', undefined], ['ol', 2]])
})

test('only addresses the server vouched for become links', () => {
  const tokens = parseInline('See https://ok.example/x. Not https://bad.example.', { urls: ['https://ok.example/x'] })
  assert.deepEqual(tokens, [
    { type: 'text', text: 'See ' },
    { type: 'link', url: 'https://ok.example/x' },
    { type: 'text', text: '. Not https://bad.example.' },
  ])
})

test('a reply that arrives in pieces is put back together', () => {
  const lines = []
  const reader = createLineReader((line) => lines.push(line))
  for (const piece of ['{"a"', ':1}\n{"b":', '2}\n\n{"c":3}']) reader.push(piece)
  reader.end()
  assert.deepEqual(lines, ['{"a":1}', '{"b":2}', '{"c":3}'])
})

test('a case is an email with a reference, what was typed, and the chat in plain words', () => {
  const [product] = products
  const form = { email: ' a@b.co ', title: 'Timer', problem: 'Never fires', tried: '', version: '3.85.2', platform: 'Windows' }
  const messages = [
    { from: 'visitor', text: 'Help' },
    { from: 'assistant', text: 'Press **Save**. [[02-dashboard]]' },
  ]
  const mail = buildCase({ product, reference: 'AS-ABCDE', form, messages })
  assert.equal(mail.email, 'a@b.co')
  assert.equal(mail.subject, '[Support AS-ABCDE] Aquatic Sentinel: Timer')
  assert.match(mail.message, /Version: 3\.85\.2\nRunning on: Windows/)
  assert.match(mail.message, /Visitor: Help\n\nAssistant: Press Save\./)
  assert.doesNotMatch(mail.message, /Already tried/)
  assert.doesNotMatch(buildCase({ product, reference: 'x', form, messages: [] }).message, /Chat with/)
  assert.equal(plainAnswer('**A** b [[c#d]].'), 'A b.')
  assert.match(newReference('AS'), /^AS-[2-9A-HJKMNP-Z]{5}$/)
})

test('the Support page promises no reply time, and the privacy page names who gets the messages', () => {
  assert.doesNotMatch(read('src/pages/Support.jsx') + read('src/data/pageMeta.js'), /within 24 hours/)
  const privacy = read('src/pages/Privacy.jsx')
  assert.match(privacy, /AI Support Assistant/)
  assert.match(privacy, /Anthropic/)
  assert.match(read('src/components/support/SupportChat.jsx'), /You are chatting with an AI assistant/)
})
