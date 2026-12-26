# Rally kit

**Concept: one continuous run.** The hero's momentum carries down the page: wide italic type, an 18° lean, lanes, and hard switches between black, orange and white.

## Build a page
Each inner page is a screen: `<Page page="classes" onNavigate={onNavigate}>` from `@shared/site/Page`, holding `Section`s. It brings the header, footer and phone bar; the content already starts below the header. Open with one `<SectionHeading as="h1">`. Put sections in the screen's `components/`.

```tsx
<Section id="training" tone="flame" edge="paper">
  <SectionHeading sectionId="training" title={<>Pick your <span className="type-outline">pace</span></>} intro="…" />
</Section>
```

`contained={false}` gives a full-bleed section; use `<Container>` for its copy. `Section` pads its own bottom for the edge lanes.

## Colour
Only `flame`, `ink`, `paper` and their opacities. Tailwind's palette is off, so `bg-slate-500` and `bg-white` do nothing.
- Follows the tone: `bg-ground text-fg text-soft border-line bg-mark text-on-mark`.
- Small text on flame is always ink. Never use flame (or `text-mark`) as text on paper: 2.9:1.
- Fields need a border of `border-fg`; `border-line` is for rules only.

## Type
- `type-display`: big headings. About 11 characters fit a line on a phone at heading size; go smaller for longer words.
- `type-label`: buttons, names, small titles. Everything else is plain body text, 16px or more.
- `type-outline`: one word per heading at most, in only a few sections, on a solid tone.

## Parts
- `Button`: `variant` mark (default), flame, ink, line; `size` md, lg. `href` makes it a link. The lean overhangs about 9px a side, so keep `gap-5` between neighbours.
- `Reveal`: the only scroll reveal; `order` staggers. Not for every item on the page.
- `slant`: the 18° lean, for edges and image frames. Counter-lean content inside with `skew-x-[18deg]`.
- `Wordmark`, `useInView`, `goTo(id)`. Plain `<a href="#id">` links already glide.
- `data/club.ts`: contact placeholders and socials. Use these; never invent details.

## Links
Take every address from `links` in `@shared/site/links` and use it as a plain `href`: `links.trainer('omar')`, `links.classType('yoga')`, `links.facility('studio')`, `links.memberships`. In code, `useGo()(href)`.
Arriving at `#/facilities/studio` scrolls to the element with id `studio`, if there is one.

## Data
`@shared/data`: `trainers`, `classTypes`, `slots`, `facilities`, `plans`, all with stable ids. A slot's `coach` is a trainer id and its `room` a facility id. `coachesOfClass`, `classesOfCoach`, `slotsOfCoach`, `coachOf`, `roomOf` and `whenOf` in `data/schedule` do the joins.

## Joining
- Every general join action is `<Button href={links.join}>`. It glides to the page's own `#join` form if it has one, otherwise it opens Contact & Join at the form.
- `useJoin().joinWith({ plan: 'stride' })` or `joinWith({ about: 'Training with Omar' })` carries the choice there. `setTerm` in `data/term` carries the membership length.
- The form is `InquiryForm` in `@shared/join`; it must sit in a section with id `join`.
- WhatsApp: `whatsappLink(message)` from `data/club`. The number is `WHATSAPP_NUMBER`, empty until the club gives one.

## Motion
300ms at most per element, `ease-run`, transform and opacity only. `MotionConfig` already honours reduced motion for framer-motion.
