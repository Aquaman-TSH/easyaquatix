import { useLayoutEffect } from 'react'
import { useLocation, useNavigationType } from 'react-router-dom'

/**
 * A single-page app keeps the browser's scroll position when the route changes,
 * so a link clicked halfway down a long page opens the next page halfway down
 * too. This puts the reader at the top of each page they navigate to.
 *
 * - Clicking a link (PUSH or REPLACE) goes to the top, or to the element named in
 *   the URL hash when there is one.
 * - Back and forward (POP) and the first page load are left to the browser, so
 *   going back returns to where the reader was.
 * - Keyed on `location.key`, which changes on every navigation, so clicking a link
 *   to the page you are already on also returns you to the top.
 */
export default function ScrollToTop() {
  const { key, hash } = useLocation()
  const navigationType = useNavigationType()

  useLayoutEffect(() => {
    if (navigationType === 'POP') return
    if (hash) {
      let id = hash.slice(1)
      try {
        id = decodeURIComponent(id)
      } catch {
        // keep the raw id if the hash is not valid percent-encoding
      }
      const target = document.getElementById(id)
      if (target) {
        target.scrollIntoView()
        return
      }
    }
    window.scrollTo(0, 0)
  }, [key, hash, navigationType])

  return null
}
