/** Glide to a section by id and move focus there. False if it is not on the page. */
export function goTo(id: string, { instant = false } = {}) {
  const target = document.getElementById(id)
  if (!target) return false
  const still = instant || window.matchMedia('(prefers-reduced-motion: reduce)').matches
  target.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' })
  target.focus({ preventScroll: true })
  return true
}
