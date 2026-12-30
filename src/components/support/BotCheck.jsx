import { useEffect, useRef } from 'react'

const SCRIPT_URL = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
let scriptLoading = null

function loadTurnstile() {
  scriptLoading ??= new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = SCRIPT_URL
    script.async = true
    script.onload = () => resolve(window.turnstile)
    script.onerror = () => {
      scriptLoading = null
      script.remove()
      reject(new Error('Turnstile did not load'))
    }
    document.head.append(script)
  })
  return scriptLoading
}

/**
 * Cloudflare's "are you a person" check. Usually it shows nothing at all. `onToken` gets a
 * token, or null when it runs out; change `key` on this component to get a new one.
 */
export default function BotCheck({ siteKey, onToken, onFail }) {
  const box = useRef(null)
  const handlers = useRef({ onToken, onFail })
  useEffect(() => {
    handlers.current = { onToken, onFail }
  })

  useEffect(() => {
    let widget = null
    let gone = false
    loadTurnstile()
      .then((turnstile) => {
        if (gone) return
        widget = turnstile.render(box.current, {
          sitekey: siteKey,
          action: 'support',
          appearance: 'interaction-only',
          callback: (token) => handlers.current.onToken(token),
          'expired-callback': () => handlers.current.onToken(null),
          'error-callback': () => handlers.current.onFail(),
        })
      })
      .catch(() => {
        if (!gone) handlers.current.onFail()
      })
    return () => {
      gone = true
      if (widget) window.turnstile?.remove(widget)
    }
  }, [siteKey])

  return <div ref={box} />
}
