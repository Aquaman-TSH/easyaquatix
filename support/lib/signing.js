// Signs the chat so the server does not have to store it. The browser holds the whole
// conversation as one opaque, signed string and sends it back with the next message. A
// visitor can read their own chat in it, but cannot change what was said, the product or
// the number of messages.

const encoder = new TextEncoder()
const decoder = new TextDecoder()

const toBase64Url = (bytes) => {
  let binary = ''
  for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192))
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

const fromBase64Url = (text) =>
  Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (char) => char.charCodeAt(0))

// `purpose` keeps the keys apart, so a visitor hash can never pass as a chat signature.
const importKey = (secret, purpose) =>
  crypto.subtle.importKey('raw', encoder.encode(`${purpose}:${secret}`), { name: 'HMAC', hash: 'SHA-256' }, false, [
    'sign',
    'verify',
  ])

export async function signChat(chat, secret) {
  const body = toBase64Url(encoder.encode(JSON.stringify(chat)))
  const signature = await crypto.subtle.sign('HMAC', await importKey(secret, 'support-chat'), encoder.encode(body))
  return `${body}.${toBase64Url(new Uint8Array(signature))}`
}

/** The chat, or null if the string was changed, cut short or never came from us. */
export async function openChat(signed, secret) {
  if (typeof signed !== 'string') return null
  const [body, signature, ...rest] = signed.split('.')
  if (!body || !signature || rest.length) return null
  try {
    const key = await importKey(secret, 'support-chat')
    const valid = await crypto.subtle.verify('HMAC', key, fromBase64Url(signature), encoder.encode(body))
    return valid ? JSON.parse(decoder.decode(fromBase64Url(body))) : null
  } catch {
    return null
  }
}

/** One home or mobile connection. An IPv6 customer gets a whole /64, so count that as one. */
function networkOf(ip) {
  if (!ip.includes(':')) return ip
  const [head, tail] = ip.toLowerCase().split('::')
  const left = head ? head.split(':') : []
  const right = tail ? tail.split(':') : []
  const groups = tail === undefined ? left : [...left, ...Array(Math.max(0, 8 - left.length - right.length)).fill('0'), ...right]
  return groups.slice(0, 4).map((group) => group.replace(/^0+(?=.)/, '')).join(':')
}

/** A code for "same visitor, same day", so that the address itself is never stored. */
export async function visitorCode(ip, day, secret) {
  const key = await importKey(secret, 'support-visitor')
  const mac = await crypto.subtle.sign('HMAC', key, encoder.encode(`${day}|${networkOf(ip)}`))
  return toBase64Url(new Uint8Array(mac).subarray(0, 12))
}
