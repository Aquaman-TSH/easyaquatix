// Smooth-scrolls to an element on the current page and moves keyboard focus to it.
// Used for in-article jump links; honours the visitor's reduced-motion setting.
export function scrollToId(id) {
  const el = document.getElementById(id)
  if (!el) return false
  const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  el.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' })
  if (el.tabIndex < 0) el.setAttribute('tabindex', '-1')
  el.focus({ preventScroll: true })
  return true
}
