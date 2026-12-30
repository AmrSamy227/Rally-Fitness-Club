import { useEffect, useState, type RefObject } from 'react'

/** Whether an element, by ref or by section id, is on screen right now. */
export function useInView(target: RefObject<Element | null> | string, initial = false) {
  const [inView, setInView] = useState(initial)
  useEffect(() => {
    const element = typeof target === 'string' ? document.getElementById(target) : target.current
    if (!element) return
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting))
    observer.observe(element)
    return () => observer.disconnect()
  }, [target])
  return inView
}
