// One answer: calls the AI, lets it read the guide sections and checks it asks for, and returns
// the reply. It can do two things only, read public material and fill in a form that the
// visitor sends themselves, so nothing a visitor writes or adds can make it change anything.

import { costOf, models, worstCaseCost } from './models.js'
import { buildSystemPrompt } from './prompt.js'

const MAX_CALLS = 5
const MAX_OUTPUT_TOKENS = 6000
const MAX_SECTIONS_PER_CALL = 5
// Sections from earlier answers are sent again, newest first, up to this many characters.
const MAX_REMEMBERED_CHARS = 12000
const MAX_CHOICES = 4
const MAX_CHOICE_CHARS = 48
const MAX_FIELDS = 8
// Kept for an hour, because people try a step before they answer. See the prices in models.js.
const KEEP = { type: 'ephemeral', ttl: '1h' }
// Said with every tool result. Without it, an urgent first step written before the guide was
// opened gets lost, because only the last message reaches the visitor.
const LAST_MESSAGE_ONLY =
  'The visitor has seen nothing you wrote before this. If something is urgent, such as unplugging a heater, put it first in your reply.'
const CASE_FIELDS = { title: 120, problem: 2500, tried: 2500, findings: 2500, version: 60, platform: 80 }

export class SupportError extends Error {
  constructor(code) {
    super(code)
    this.code = code
  }
}

const tools = [
  {
    name: 'open_guide_sections',
    description:
      'Read sections of the public product guide, or checks. Give the ids exactly as they are in the lists, for example "09-devices#lights" or "check:router". Ask for everything you expect to need in one call.',
    input_schema: {
      type: 'object',
      properties: {
        ids: { type: 'array', items: { type: 'string' }, description: `One to ${MAX_SECTIONS_PER_CALL} section ids.` },
      },
      required: ['ids'],
      additionalProperties: false,
    },
  },
  {
    name: 'prepare_case',
    description:
      'Fill in the form the visitor uses to send this problem to a person at Easy Aquatix. Nothing is sent until the visitor presses Send. Use it when the problem needs a person.',
    input_schema: {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'The problem in a few words.' },
        problem: { type: 'string', description: 'What happens, what they expected, and when it started.' },
        tried: { type: 'string', description: 'Each thing that was tried and what came of it. Empty if nothing was.' },
        findings: {
          type: 'string',
          description: 'For the person who takes over: what the evidence shows, what has been ruled out and how, and your most likely explanation with how sure you are. Empty if you found nothing.',
        },
        version: { type: 'string', description: 'Product version, if they gave it. Otherwise empty.' },
        platform: { type: 'string', description: 'What it runs on, if they said. Otherwise empty.' },
      },
      required: ['title', 'problem', 'tried', 'findings', 'version', 'platform'],
      additionalProperties: false,
    },
  },
]

const sectionText = (section) => `<section id="${section.id}" title="${section.title}">\n${section.text}\n</section>`

function openSections(input, pack) {
  const ids = Array.isArray(input?.ids) ? input.ids.filter((id) => typeof id === 'string') : []
  // Accept an id copied together with its brackets or its title.
  const wanted = [...new Set(ids.map((id) => id.replace(/^\[\[|\]\]$/g, '').split('|')[0].trim()))].slice(0, MAX_SECTIONS_PER_CALL)
  const found = wanted.filter((id) => pack.sections.has(id))
  const missing = wanted.filter((id) => !pack.sections.has(id))
  const parts = found.map((id) => sectionText(pack.sections.get(id)))
  if (missing.length || !wanted.length) {
    parts.push(`No such section: ${missing.join(', ') || '(none given)'}. Use ids exactly as they are in the contents list.`)
  }
  return { found, content: parts.join('\n\n'), failed: found.length === 0 }
}

function readCase(input) {
  const draft = {}
  for (const [field, max] of Object.entries(CASE_FIELDS)) {
    draft[field] = typeof input?.[field] === 'string' ? input[field].trim().slice(0, max) : ''
  }
  return draft.title && draft.problem ? draft : null
}

/** Keeps the citations and addresses that are really in the guide, and drops invented ones. */
export function checkLinks(text, pack) {
  const links = {}
  const cited = text.replace(/\s*\[\[([^\]\n]+)\]\]/g, (whole, id) => {
    const section = pack.sections.get(id.trim())
    if (!section?.url) return ''
    links[section.id] = { title: section.title, url: section.url }
    return ` [[${section.id}]]`
  })
  pack.urls ??= new Set(
    [...pack.sections.values()].flatMap((s) => s.text.match(/https?:\/\/[^\s<>()[\]"'`*|]+/g) ?? []).map((url) => url.replace(/[.,;:!?]+$/, ''))
  )
  const urls = [...new Set(cited.match(/https?:\/\/[^\s<>()[\]"'`*]+/g) ?? [])]
    .map((url) => url.replace(/[.,;:!?]+$/, ''))
    .filter((url) => pack.urls.has(url))
  return { text: cited.trim(), links, urls }
}

/**
 * Takes the ways to answer off the end of a reply: buttons, [[choices: Yes | No | Not sure]],
 * or boxes to type in, [[fields: Temperature | pH]]. Boxes win if a reply has both.
 */
export function takeAnswers(text) {
  const found = { choices: [], fields: [] }
  const rest = text.replace(/\s*\[\[\s*(choices|fields):([^\]]*)\]\]/gi, (whole, kind, list) => {
    found[kind.toLowerCase()].push(...list.split('|').map((label) => label.replace(/[*`]/g, '').replace(/:\s*$/, '').trim()))
    return ''
  })
  const usable = (labels, most) => [...new Set(labels)].filter((label) => label && label.length <= MAX_CHOICE_CHARS).slice(0, most)
  const fields = usable(found.fields, MAX_FIELDS)
  const choices = usable(found.choices, MAX_CHOICES)
  return { text: rest.trim(), choices: choices.length > 1 && !fields.length ? choices : [], fields }
}

const FILE_NAMES = { log: 'diagnostic log', report: 'support report', text: 'text file' }

/** A file that the visitor added, marked as evidence. It cannot close its own mark. */
const fileText = (file) =>
  `The visitor added an extract of a ${FILE_NAMES[file.kind]}, cleaned in their browser:\n\n<visitor_file kind="${file.kind}">\n${file.text.replace(/<(\/?)visitor_file/gi, '($1visitor_file')}\n</visitor_file>`

const ask = (question, file, intro) => [
  ...(file ? [{ type: 'text', text: fileText(file) }] : []),
  { type: 'text', text: intro + question },
]

/** The chat so far, then the sections that were read in it, then the new question. */
function buildMessages({ pack, details, turns, question, file }) {
  const about = [
    details?.version && `version ${details.version}`,
    details?.platform && `running on ${details.platform}`,
    details?.writingFrom && `writing to you from a device with ${details.writingFrom}`,
  ].filter(Boolean)
  const intro = about.length ? `(From the page: ${about.join(', ')}.)\n\n` : ''
  const messages = []
  turns.forEach((turn, i) => {
    messages.push({ role: 'user', content: ask(turn.question, turn.file, i === 0 ? intro : '') })
    messages.push({ role: 'assistant', content: [{ type: 'text', text: turn.answer }] })
  })
  // Everything up to here is the same next time, so it is kept.
  if (turns.length) messages.at(-1).content[0].cache_control = KEEP

  const remembered = []
  let size = 0
  for (const id of [...new Set(turns.flatMap((turn) => turn.sections).reverse())]) {
    const section = pack.sections.get(id)
    if (!section || size + section.text.length > MAX_REMEMBERED_CHARS) continue
    size += section.text.length
    remembered.push(sectionText(section))
  }
  const content = []
  if (remembered.length) {
    content.push({ type: 'text', text: `Sections you already opened in this chat:\n\n${remembered.join('\n\n')}` })
  }
  content.push(...ask(question, file, turns.length ? '' : intro))
  messages.push({ role: 'user', content })
  return messages
}

export function requestFor({ model, pack, messages, lastCall, withEvidence = false }) {
  const system = [{ type: 'text', text: buildSystemPrompt(pack), cache_control: KEEP }]
  if (withEvidence && pack.evidence) system.push({ type: 'text', text: `# The file they added\n${pack.evidence}` })
  const request = {
    model,
    max_tokens: MAX_OUTPUT_TOKENS,
    output_config: { effort: 'medium' },
    system,
    tools,
    // On the last allowed call it has to answer with what it has.
    tool_choice: { type: lastCall ? 'none' : 'auto' },
    messages,
  }
  if (models[model]?.fallbacks) {
    request.betas = ['server-side-fallback-2026-07-01']
    request.fallbacks = 'default'
  }
  return request
}

export const worstCallCost = (request) =>
  worstCaseCost(
    request.model,
    JSON.stringify([request.system, request.tools, request.messages]).length,
    request.max_tokens
  )

/**
 * @param client   an Anthropic client
 * @param limits   sets money aside before each call (see limits.js)
 * @param file     the extract of a file added to this message, as { kind, text }
 * @param onStep   told what is happening, for the "Reading…" line on the page
 */
export async function answerQuestion({ client, limits, model, pack, details, turns, question, file = null, onStep = () => {} }) {
  const messages = buildMessages({ pack, details, turns, question, file })
  const withEvidence = Boolean(file) || turns.some((turn) => turn.file)
  const opened = []
  let draft = null

  for (let call = 1; call <= MAX_CALLS; call += 1) {
    const request = requestFor({ model, pack, messages, lastCall: call === MAX_CALLS, withEvidence })
    const reserved = worstCallCost(request)
    if (!(await limits.reserve(reserved))) throw new SupportError('resting')
    let response
    try {
      response = await client.beta.messages.create(request)
    } catch (error) {
      // An answer that failed is not billed. A dropped connection might be, so keep that money aside.
      if (error?.status) await limits.settle(reserved, 0)
      throw error
    }
    await limits.settle(reserved, costOf(response))

    if (response.stop_reason === 'refusal') throw new SupportError('declined')
    if (response.stop_reason === 'tool_use') {
      messages.push({ role: 'assistant', content: response.content })
      const results = response.content
        .filter((block) => block.type === 'tool_use')
        .map((block) => {
          const result = { type: 'tool_result', tool_use_id: block.id }
          if (block.name === 'open_guide_sections') {
            const { found, content, failed } = openSections(block.input, pack)
            opened.push(...found)
            if (found.length) onStep({ reading: found.map((id) => pack.sections.get(id).title) })
            return { ...result, content, is_error: failed }
          }
          if (block.name === 'prepare_case') {
            const filled = readCase(block.input)
            if (!filled) return { ...result, content: 'The title and the problem are both needed.', is_error: true }
            draft = filled
            return { ...result, content: 'The form is on their screen now, below your next reply. They have not sent it yet.' }
          }
          return { ...result, content: 'There is no such tool.', is_error: true }
        })
      messages.push({ role: 'user', content: [...results, { type: 'text', text: LAST_MESSAGE_ONLY }] })
      continue
    }

    const text = response.content
      .filter((block) => block.type === 'text')
      .map((block) => block.text)
      .join('')
      .trim()
    const answer = takeAnswers(text)
    if (!answer.text) throw new SupportError('failed')
    return { ...checkLinks(answer.text, pack), choices: answer.choices, fields: answer.fields, sections: [...new Set(opened)], case: draft }
  }
  throw new SupportError('failed')
}
