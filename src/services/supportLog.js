// Reads a diagnostic log or support report in the visitor's browser and makes a short, cleaned
// extract of it. The file itself is never uploaded: only the extract is, after the visitor had
// the chance to read it. Names, addresses and ids are replaced by labels such as device-1. What
// a label stands for stays in the browser, which puts the names back when it shows a reply.
// Pure functions, tested in scripts/support.test.mjs.

export const FILE_LIMITS = { bytes: 30 * 1024 * 1024, extractChars: 14000 }

const LINE = /^(\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?Z) \[([A-Z]+)\] (.*)$/
const QUIET_MS = 10 * 60 * 1000
const TOGETHER_MS = 2 * 60 * 1000
const DAY_MS = 24 * 60 * 60 * 1000

// Hosts that say which service failed and nothing about the visitor.
const KNOWN_HOSTS = /(?:^|\.)(?:tuya\w*\.com|iotbing\.com|github\.com|githubusercontent\.com|googleapis\.com|gmail\.com|office365\.com|outlook\.com|openai\.com|anthropic\.com|open-meteo\.com|tplinkcloud\.com|argotunnel\.com)$|^api\.trycloudflare\.com$|^(?:www\.)?cloudflare\.com$/i

// Addresses without http:// in front. Only common endings, so that file names stay readable.
const BARE_HOST = /(?<![\w.@/\\-])(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+(?:com|net|org|io|app|dev|me|co|us|uk|ca|au|nz|de|fr|nl|be|it|es|se|no|pl|ch|at|eu|info|biz|xyz|online|site|cloud|tech|home|page|link|club|family|name|tv|cc|shop|store|space|live|world)(?![\w-]|\.\w)/gi

const escapeRe = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'

/**
 * Replaces private details by labels, the same detail always by the same label. Hand it the
 * `memory` of an earlier cleaner to keep using its labels for a second file.
 */
export function createCleaner(memory) {
  const labels = new Map(memory?.labels) // detail → label
  const names = { ...memory?.names } // label → what the visitor calls it, or its address
  const counts = { ...memory?.counts }
  const networks = new Map(memory?.networks)
  let nameRe = null

  const label = (kind, detail) => {
    const known = labels.get(detail)
    if (known) return known
    counts[kind] = (counts[kind] ?? 0) + 1
    const made = `${kind}-${counts[kind]}`
    labels.set(detail, made)
    return made
  }

  const networkLabel = (network) => {
    if (!networks.has(network)) {
      const made = `net-${letters[networks.size] ?? 'Z'}`
      networks.set(network, made)
      names[made] = `${network}.x`
    }
    return networks.get(network)
  }

  const cleanAddress = (address) => {
    const parts = address.split('.').map(Number)
    if (parts.some((n) => n > 255)) return address
    const [a, b] = parts
    if (a === 127 || a === 0 || a === 255) return address
    if (a === 169 && b === 254) return '[169.254 address: none from the router]'
    const home = a === 10 || (a === 192 && b === 168) || (a === 172 && b >= 16 && b <= 31)
    if (a === 100 && b >= 64 && b <= 127) return '[VPN or carrier address]'
    if (!home) return '[internet address]'
    const made = `${networkLabel(parts.slice(0, 3).join('.'))}.${parts[3]}`
    names[made] = address
    return made
  }

  return {
    names,

    memory: () => ({ labels: [...labels], names, counts, networks: [...networks] }),

    networkLabel,

    /** Remembers a name, so that it is replaced everywhere. Returns its label. */
    learn(kind, name, id) {
      const text = name.trim()
      if (text.length < 3 || /^(?:device|schedule|automation)-\d+$/.test(text)) return text
      const made = labels.get(text) ?? (id && labels.get(id)) ?? label(kind, text)
      labels.set(text, made)
      if (id) labels.set(id, made)
      // Marks that would be read as formatting are of no use in a name.
      names[made] = text.replace(/[[\]*`|]/g, '')
      nameRe = null
      return made
    },

    /** For a device without a known name, lets the visitor see its address instead of a label. */
    locate(id, address) {
      const made = label('device', id)
      names[made] ??= `device at ${address}`
      nameRe = null
      return made
    },

    clean(text) {
      nameRe ??= (() => {
        const known = [...labels.keys()].sort((a, b) => b.length - a.length).map(escapeRe)
        return known.length ? new RegExp(`(?<![\\w-])(?:${known.join('|')})(?![\\w-])`, 'g') : /(?!)/g
      })()
      return text
        .replace(nameRe, (found) => labels.get(found))
        .replace(/(Bearer\s+)[\w.-]+/gi, '$1[hidden]')
        .replace(/(\b(?:local[_-]?key|access[_-]?(?:key|token|id)|secret[_-]?(?:key)?|api[_-]?key|password|passwd|pwd|token|authorization|client[_-]?secret|refresh[_-]?token|user[_-]?code|(?:pair(?:ing)?|verification)[ _-]?code|uid)\b["']?\s*[:=]\s*["']?)(?!\[hidden\]|\*{3}|MISSING)[^"'\s,}]+/gi, '$1[hidden]')
        .replace(/\b(?:sk|pk|rk|gh[pousr]|xox[abp]|AIza)[-_][\w-]{12,}|\bAIza[\w-]{16,}/g, '[hidden]')
        .replace(/\b(?:https?|wss?|rtsps?):\/\/[^\s"'<>)\]]+/gi, (url) => {
          const host = /^\w+:\/\/(?:[^/@]*@)?([^/:?#]+)/.exec(url)?.[1] ?? ''
          if (/^\d+\.\d+\.\d+\.\d+$/.test(host)) return `http://${cleanAddress(host)}`
          return KNOWN_HOSTS.test(host) ? host : '[web address]'
        })
        .replace(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, '[email]')
        .replace(BARE_HOST, (host) => (KNOWN_HOSTS.test(host) ? host : '[web address]'))
        .replace(/\b[\w-]+\.(?:local|lan|internal|localdomain)\b/gi, '[computer name]')
        .replace(/((?:[A-Z]:)?\\+Users\\+|\/(?:Users|home)\/)[^\\/\s:"']+(?: [^\\/\s:"']+)*(?=[\\/])/gi, '$1[user]')
        .replace(/(\\Users\\+|\/(?:Users|home)\/)(?!\[user\])[^\\/\s:"']+/gi, '$1[user]')
        .replace(/\b(lat(?:itude)?|lon(?:gitude)?|lng)(["']?\s*[:=]\s*["']?)-?\d+(?:\.\d+)?/gi, '$1$2[hidden]')
        .replace(/\b(?:[0-9a-f]{2}[:-]){5}[0-9a-f]{2}\b/gi, '[hardware address]')
        .replace(/(?<![\w:])[0-9a-f:]{4,39}(?![\w:])/gi, (found) => (found.includes('::') || found.split(':').length === 8 ? '[IPv6 address]' : found))
        .replace(/(?<![\w.])(\d{1,3}(?:\.\d{1,3}){3})(?![\w]|\.\d)/g, (_, address) => cleanAddress(address))
        .replace(/(?<![\w.])((?:192\.168|10\.\d{1,3}|172\.(?:1[6-9]|2\d|3[01]))\.\d{1,3})(?:\.(?:x|\*|0\/24))?(?![\w.]*\d)/g, (_, network) => `${networkLabel(network)}.*`)
        .replace(/\b[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}\b/gi, '[id]')
        .replace(/\b(?=[a-z]*\d)(?=\d*[a-z])[a-z0-9]{18,26}\b/g, (id) => label('device', id))
        .replace(/\b[A-Za-z0-9+/_-]{40,}={0,2}/g, '[hidden]')
    },
  }
}

/** Puts the visitor's own names back into a text that uses labels. */
export const restoreNames = (text, names = {}) =>
  text.replace(/\b(?:(?:device|schedule|automation)-\d+\b|net-[A-Z]\b(?:\.(?:\d+\b|\*))?)/g, (made) => names[made.replace('.*', '')] ?? made)

/** For each known name in what the visitor wrote, says which label the extract uses for it. */
export function explainNames(text, names = {}) {
  const lower = text.toLowerCase()
  const used = Object.entries(names).filter(([made, name]) => !made.startsWith('net-') && name.length >= 3 && lower.includes(name.toLowerCase()))
  return used.length ? `${text}\n\n(In the file: ${used.slice(0, 10).map(([made, name]) => `"${name.slice(0, 60)}" is ${made}`).join(', ')}.)` : text
}

const networkOf = (text) => /net-[A-Z]/.exec(text)?.[0]

const two = (n) => String(n).padStart(2, '0')
const clock = (ms) => {
  const d = new Date(ms)
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}`
}
const span = (ms) => {
  const minutes = Math.round(ms / 60000)
  if (minutes < 60) return `${minutes} min`
  return `${Math.floor(minutes / 60)} h ${minutes % 60} min`
}

function parseLines(text) {
  const entries = []
  for (const line of text.split(/\r?\n/)) {
    const match = LINE.exec(line)
    if (match) entries.push({ at: Date.parse(match[1]), level: match[2], text: match[3] })
  }
  return entries
}

/** Periods in which the app wrote nothing: closed if it started again after, otherwise asleep. */
function quietPeriods(entries, started) {
  const periods = []
  for (let i = 1; i < entries.length; i += 1) {
    const gap = entries[i].at - entries[i - 1].at
    if (gap < QUIET_MS) continue
    const restarted = entries.slice(i, i + 40).some((entry) => started.test(entry.text) && entry.at - entries[i].at < 60_000)
    periods.push({ from: entries[i - 1].at, to: entries[i].at, restarted })
  }
  return periods
}

/** The moment at which the most devices stopped answering within two minutes of each other. */
function droppedTogether(failures) {
  const firsts = []
  const lastSeen = new Map()
  for (const { at, device } of failures) {
    // A new failure after an hour of peace counts as dropping off again.
    if (!lastSeen.has(device) || at - lastSeen.get(device) > 60 * 60 * 1000) firsts.push({ at, device })
    lastSeen.set(device, at)
  }
  let best = null
  let start = 0
  for (let end = 0; end < firsts.length; end += 1) {
    while (firsts[end].at - firsts[start].at > TOGETHER_MS) start += 1
    const devices = new Set(firsts.slice(start, end + 1).map((f) => f.device))
    if (devices.size >= 2 && devices.size > (best?.devices.length ?? 0)) best = { at: firsts[start].at, devices: [...devices] }
  }
  return best
}

function logExtract(entries, rules, cleaner, { around, budget }) {
  for (const { text } of entries) {
    for (const re of rules.names) {
      const groups = re.exec(text)?.groups
      if (!groups) continue
      for (const kind of ['device', 'schedule', 'automation']) if (groups[kind]) cleaner.learn(kind, groups[kind], kind === 'device' ? groups.id : undefined)
      break
    }
  }

  const last = entries.at(-1).at
  const target = around ?? last
  // Around a given moment: two hours before it to one hour after. Otherwise the last day.
  const from = around ? around - 2 * 60 * 60 * 1000 : last - DAY_MS
  const to = around ? around + 60 * 60 * 1000 : last
  const usable = entries.filter((entry) => !rules.skip.test(entry.text))
  const near = usable.filter((entry) => entry.at >= from && entry.at <= to)

  const counted = new Map()
  const failures = []
  const readings = new Map()
  const groups = new Map()
  const addresses = new Map() // device → its address at home
  let ownNetworks = [] // where the computer was when it last searched for devices
  for (const entry of near) {
    for (const reading of rules.readings) {
      const match = reading.re.exec(entry.text)
      if (match) readings.set(reading.label, `${cleaner.clean(reading.show(match.groups))} (${clock(entry.at)})`)
    }
    const device = rules.deviceAddress.exec(entry.text)?.groups
    if (device) addresses.set(cleaner.locate(device.id, device.ip), cleaner.clean(device.ip))
    const searched = rules.searched.exec(entry.text)?.[1]
    if (searched) ownNetworks = [...new Set([...cleaner.clean(searched).matchAll(/net-[A-Z]/g)].map(([n]) => n))]
    const event = rules.events.find((e) => e.re.test(entry.text))
    const loud = entry.level === 'WARN' || entry.level === 'ERROR'
    if (!event && !loud) continue
    const text = cleaner.clean(entry.text)
    const who = /\bdevice-\d+\b/.exec(text)?.[0]
    if (event) {
      const count = counted.get(event.id) ?? { label: event.label, times: 0, first: entry.at, devices: new Map() }
      count.times += 1
      count.last = entry.at
      if (who) count.devices.set(who, (count.devices.get(who) ?? 0) + 1)
      counted.set(event.id, count)
      if (event.down && who) failures.push({ at: entry.at, device: who })
    }
    if (loud) {
      const key = text.replace(/\d+(?:\.\d+)?/g, (n, at) => (/device-$|schedule-$|automation-$/.test(text.slice(0, at)) ? n : '#')).slice(0, 160)
      const group = groups.get(key) ?? { times: 0 }
      groups.set(key, { times: group.times + 1, last: entry.at, level: entry.level, text })
    }
  }

  const out = []
  const add = (title, lines) => lines.length && out.push(`## ${title}`, ...lines, '')
  out.push(
    `The file covers ${clock(entries[0].at)} to ${clock(last)} in the visitor's local time, ${entries.length} lines.`,
    around ? `This extract is about ${clock(around)}, from 2 hours before to 1 hour after.` : 'This extract is about the last 24 hours in the file.',
    near.length ? '' : 'The file has no lines from that time.\n'
  )
  add('Counted events', [...counted].map(([id, c]) => {
    const devices = [...c.devices].sort((a, b) => b[1] - a[1])
    const who = devices.length ? `; ${devices.slice(0, 8).map(([d, n]) => `${d} ×${n}`).join(', ')}${devices.length > 8 ? ` and ${devices.length - 8} more` : ''}` : ''
    return `- ${id} | ${c.label}: ${c.times}×, first ${clock(c.first)}, last ${clock(c.last)}${who}`
  }))
  const homes = [...new Set([...addresses.values()].map(networkOf))].filter(Boolean)
  const elsewhere = ownNetworks.length > 0 && homes.length > 0 && !homes.some((n) => ownNetworks.includes(n))
  const together = droppedTogether(failures)
  const quiet = quietPeriods(entries, rules.started).filter((p) => p.to >= from && p.from <= to)
  add('Patterns', [
    ...(together ? [`- ${together.devices.length} devices stopped answering within 2 minutes of each other at ${clock(together.at)}: ${together.devices.slice(0, 12).join(', ')}`] : []),
    ...(elsewhere ? [`- This computer is on another network than the devices: it last searched ${ownNetworks.join(' and ')}, but the devices' addresses are on ${homes.join(' and ')}`] : []),
    ...quiet.slice(-6).map((p) => `- Nothing was written from ${clock(p.from)} to ${clock(p.to)} (${span(p.to - p.from)}), then ${p.restarted ? 'the app started again: it was closed' : 'it went on without a restart: the computer was probably asleep'}`),
    `- The app started ${near.filter((e) => rules.started.test(e.text)).length} time(s) in this period`,
  ])
  add('Devices and their addresses at home', [...addresses].slice(0, 30).map(([device, address]) => `- ${device} at ${address}`))
  add('Latest network readings', [...readings].map(([name, value]) => `- ${name}: ${value}`))

  const loudest = [...groups.values()].sort((a, b) => b.last - a.last || b.times - a.times)
  const closing = usable
    .filter((entry) => entry.at <= target + 5 * 60 * 1000 && !rules.noise.test(entry.text))
    .slice(-400)
    .map((entry) => `${clock(entry.at).slice(11)} ${entry.level} ${cleaner.clean(entry.text).slice(0, 220)}`)
  const head = out.join('\n')
  const room = Math.max(0, budget - head.length)
  out.push(`## Warnings and errors, newest first, same ones counted once`, fit(loudest.map((g) => `- ${g.times}×, last ${clock(g.last)} ${g.level} ${g.text.slice(0, 260)}`), room * 0.55), '')
  out.push(`## Last lines before ${clock(target)}`, fit(squeeze(closing.reverse()), room * 0.4).split('\n').reverse().join('\n'))
  return out.join('\n')
}

/** From lines that say the same apart from the time and numbers, keeps the first in the list. */
function squeeze(lines) {
  const recent = []
  return lines.filter((line) => {
    const key = line.slice(9).replace(/\d+/g, '#')
    if (recent.includes(key)) return false
    recent.push(key)
    if (recent.length > 30) recent.shift()
    return true
  })
}

/** As many whole lines as fit. */
function fit(lines, room) {
  let size = 0
  const kept = []
  for (const line of lines) {
    size += line.length + 1
    if (size > room) break
    kept.push(line)
  }
  return kept.join('\n') || '(none)'
}

/** Whether a text is a report that the product made itself, for example one that was copied. */
export const isReport = (text, rules) => Boolean(rules?.report.test(text.trimStart()))

/** The report's parts, by title. */
function splitReport(text) {
  const parts = { '': [] }
  let title = ''
  for (const line of text.split(/\r?\n/)) {
    const heading = /^== (.+?)(?: \(|$)/.exec(line)
    if (heading) parts[(title = heading[1])] = []
    else parts[title].push(line)
  }
  return Object.fromEntries(Object.entries(parts).map(([key, lines]) => [key, lines.join('\n').trim()]))
}

/**
 * @param text    the file's text
 * @param rules   the product's log rules, for example support/products/aquatic-sentinel/log.js
 * @param around  the moment it went wrong, in milliseconds; the end of the file if left out
 * @param memory  from the file before this one in the same chat, so that labels stay the same
 * @returns {{kind: 'log'|'report'|'text', extract: string, memory: object, lines: number, from?: number, to?: number}}
 *   or null when it is not a text file. `memory.names` says what each label stands for.
 */
export function readSupportFile(text, rules, { around, memory, budget = FILE_LIMITS.extractChars } = {}) {
  if (text.includes('\0') || !text.trim()) return null
  const cleaner = createCleaner(memory)
  const result = (kind, extract, more) => ({ kind, extract: extract.slice(0, budget), memory: cleaner.memory(), ...more })

  if (rules.report.test(text)) {
    // The app labelled this file itself. Its labels are changed to the ones this chat uses.
    const { Names: key = '', ...parts } = splitReport(text)
    const mine = {}
    for (const line of key.split('\n')) {
      const match = /^((device|schedule|automation|net)-\w+) = (.+)$/.exec(line)
      if (match) mine[match[1]] = match[2] === 'net' ? cleaner.networkLabel(match[3].replace(/\.x$/, '')) : cleaner.learn(match[2], match[3])
    }
    const relabel = (body) => body.replace(/\b(?:(?:device|schedule|automation)-\d+|net-[A-Z])\b/g, (made) => mine[made] ?? made)
    const { 'Recent activity': activity = '', '': about, ...checks } = parts
    const top = cleaner
      .clean(relabel([about, ...Object.entries(checks).map(([title, body]) => `## ${title}\n${body}`)].join('\n\n')))
      .slice(0, budget * 0.6)
    const entries = parseLines(relabel(activity))
    const rest = entries.length ? `\n\n# Recent activity\n${logExtract(entries, rules, cleaner, { around, budget: budget - top.length - 40 })}` : ''
    return result('report', top + rest, { lines: entries.length })
  }

  const entries = parseLines(text)
  if (entries.length) {
    return result('log', logExtract(entries, rules, cleaner, { around, budget }), {
      lines: entries.length,
      from: entries[0].at,
      to: entries.at(-1).at,
    })
  }

  const kept = text.length > budget ? `${text.slice(0, budget * 0.3)}\n[…]\n${text.slice(-budget * 0.65)}` : text
  return result('text', cleaner.clean(kept), { lines: text.split('\n').length })
}
