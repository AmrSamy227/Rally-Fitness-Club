# RALLY Phase 07 — Motion System

## 1. GSAP Orchestration (`gsap` 3.15.1)
- **Primary Curve**: `power2.out` / `expo.out` aligned with RALLY `--ease-run: cubic-bezier(0.23, 1, 0.32, 1)`.
- **Staggered Entrance**: KPI cards & list items use `gsap.from` with `opacity: 0, y: 8, duration: 0.28, stagger: 0.035` inside `gsap.context()` so React strict mode and unmount clean up deterministically with zero memory leaks.
- **Reduced Motion**: Always wrapped in `gsap.matchMedia('(prefers-reduced-motion: no-preference)', ...)` so users with `prefers-reduced-motion: reduce` receive immediate final states with zero transform motion.
- **Anti-Patterns Avoided**: No layout-thrashing width/height animations, no infinite loops on operational surfaces, no blocking user clicks during entrance.
