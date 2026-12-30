// One answer: calls the AI, lets it read the guide sections it asks for, and returns the
// reply. It can do two things only, read the public guide and fill in a form that the
// visitor sends themselves, so nothing a visitor writes can make it change anything.

import { costOf, models, worstCaseCost } from './models.js'
import { buildSystemPrompt } from './prompt.js'

const MAX_CALLS = 4
const MAX_OUTPUT_TOKENS = 6000
const MAX_SECTIONS_PER_CALL = 5
// Sections from earlier answers are sent again, newest first, up to this many characters.
const MAX_REMEMBERED_CHARS = 16000
// Said with every tool result. Without it, an urgent first step written before the guide was
// opened gets lost, because only the last message reaches the visitor.
const LAST_MESSAGE_ONLY =
  'The visitor has seen nothing you wrote before this. If something is urgent, such as unplugging a heater, put it first in your reply.'
const CASE_FIELDS = { title: 120, problem: 2500, tried: 2500, version: 60, platform: 80 }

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
      'Read sections of the public product guide. Give the ids exactly as they are in the contents list, for example "09-devices#lights". Ask for everything you expect to need in one call.',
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
        version: { type: 'string', description: 'Product version, if they gave it. Otherwise empty.' },
        platform: { type: 'string', description: 'What it runs on, if they said. Otherwise empty.' },
      },
      required: ['title', 'problem', 'tried', 'version', 'platform'],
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
    if (!section) return ''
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

/** Earlier questions and answers as plain text, then the sections already read, then the new question. */
function buildMessages({ pack, details, turns, question }) {
  const about = [details?.version && `version ${details.version}`, details?.platform && `running on ${details.platform}`].filter(Boolean)
  const intro = about.length ? `(From the form on the page: ${about.join(', ')}.)\n\n` : ''
  const messages = []
  turns.forEach((turn, i) => {
    messages.push({ role: 'user', content: (i === 0 ? intro : '') + turn.question })
    messages.push({ role: 'assistant', content: turn.answer })
  })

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
    content.push({ type: 'text', text: `Guide sections you already opened in this chat:\n\n${remembered.join('\n\n')}` })
  }
  content.push({ type: 'text', text: (turns.length ? '' : intro) + question })
  messages.push({ role: 'user', content })
  return messages
}

export function requestFor({ model, pack, messages, lastCall }) {
  const request = {
    model,
    max_tokens: MAX_OUTPUT_TOKENS,
    output_config: { effort: 'medium' },
    system: [{ type: 'text', text: buildSystemPrompt(pack), cache_control: { type: 'ephemeral' } }],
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
 * @param onStep   told what is happening, for the "Reading…" line on the page
 */
export async function answerQuestion({ client, limits, model, pack, details, turns, question, onStep = () => {} }) {
  const messages = buildMessages({ pack, details, turns, question })
  const opened = []
  let draft = null

  for (let call = 1; call <= MAX_CALLS; call += 1) {
    const request = requestFor({ model, pack, messages, lastCall: call === MAX_CALLS })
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
    if (!text) throw new SupportError('failed')
    return { ...checkLinks(text, pack), sections: [...new Set(opened)], case: draft }
  }
  throw new SupportError('failed')
}
