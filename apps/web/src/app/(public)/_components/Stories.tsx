'use client'

import React, { useRef, useState } from 'react'
import { motion } from 'framer-motion'

import { Reveal } from '@/components/brand/Reveal'
import { Section } from '@/components/brand/Section'
import { SectionHeading } from '@/components/brand/SectionHeading'

const LANES = ['w-[12%]', 'w-[42%]', 'w-full']

const STORIES = [
  {
    id: 'starter',
    tab: 'Starter',
    title: 'From empty bar to first deadlift',
    image: 'https://cdn.magicpatterns.com/patterns/generated-images/0d7888fa-f032-4ed7-94a9-c6252caab7bc.jpg',
    alt: 'A woman lifting a barbell from the floor',
    focus: 'object-[62%_30%]',
    steps: [
      { when: 'Week 1', what: 'Never touched a barbell. Learns the hinge with an empty one.' },
      { when: 'Month 2', what: 'Adds the first plates. Two fixed evenings a week.' },
      { when: 'Month 6', what: 'Pulls her own bodyweight, then helps a newcomer set up.' },
    ],
  },
  {
    id: 'comeback',
    tab: 'Comeback',
    title: 'From out of breath to 5 km',
    image: 'https://cdn.magicpatterns.com/patterns/generated-images/3f77eebc-1e87-49a5-b5e9-14163ce1bb96.jpg',
    alt: 'A man in his forties smiling as he runs on a treadmill',
    focus: 'object-[50%_20%]',
    steps: [
      { when: 'Week 1', what: 'Ten years off. Walks for twenty minutes, before work.' },
      { when: 'Month 2', what: 'Runs one minute, walks one minute, and adds mobility on Mondays.' },
      { when: 'Month 6', what: 'Runs 5 km without stopping. The morning group waits at the end.' },
    ],
  },
  {
    id: 'regular',
    tab: 'Regular',
    title: 'From the back row to the front',
    image: 'https://cdn.magicpatterns.com/patterns/generated-images/85e4b661-de17-4478-bce3-f0bf0f7514f0.jpg',
    alt: 'A woman in a white sports hijab riding an indoor bike',
    focus: 'object-[60%_30%]',
    steps: [
      { when: 'Week 1', what: 'Books one cycling class and takes the bike nearest the door.' },
      { when: 'Month 2', what: 'Comes every week. Knows the names on both sides.' },
      { when: 'Month 6', what: 'Rides in front, and brings two friends along.' },
    ],
  },
]

export function Stories() {
  const [active, setActive] = useState(0)
  const tabs = useRef<(HTMLButtonElement | null)[]>([])
  const story = STORIES[active] ?? STORIES[0]!

  const onKeyDown = (event: React.KeyboardEvent) => {
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
    if (!step) return
    event.preventDefault()
    const next = (active + step + STORIES.length) % STORIES.length
    setActive(next)
    tabs.current[next]?.focus()
  }

  return (
    <Section id="stories" tone="ink" edge="paper">
      <SectionHeading
        sectionId="stories"
        title="Small starts. Long runs."
        intro="What six months can look like. These are demo stories, written to show the idea. Real members’ stories will replace them."
      />
      <Reveal className="mt-12 grid gap-8 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:gap-10 lg:mt-16 lg:gap-20">
        <div className="relative aspect-[5/4] overflow-hidden rounded-[3px] md:aspect-auto md:min-h-[34rem] lg:min-h-[40rem]">
          {STORIES.map((s, i) => (
            <img
              key={s.id}
              src={s.image}
              alt={i === active ? s.alt : ''}
              aria-hidden={i !== active}
              loading="lazy"
              className={`absolute inset-0 size-full object-cover transition-opacity duration-200 ease-run ${s.focus} ${i === active ? 'opacity-100' : 'opacity-0'}`}
            />
          ))}
          <p className="type-label absolute bottom-0 left-0 bg-ink py-2 pr-4 text-base text-paper">Demo story</p>
        </div>

        <div className="flex min-w-0 flex-col">
          <div role="tablist" aria-label="Demo stories" onKeyDown={onKeyDown} className="grid grid-cols-3 border-b border-line">
            {STORIES.map((s, i) => (
              <button
                key={s.id}
                ref={(el) => {
                  tabs.current[i] = el
                }}
                type="button"
                role="tab"
                id={`story-tab-${s.id}`}
                aria-selected={i === active}
                aria-controls="story-panel"
                tabIndex={i === active ? 0 : -1}
                onClick={() => setActive(i)}
                className={`type-label relative min-h-12 cursor-pointer text-left text-base transition-colors duration-150 ease-run sm:text-xl ${i === active ? 'text-fg' : 'text-soft hover:text-mark'}`}
              >
                {s.tab}
                <span
                  aria-hidden="true"
                  className={`slant absolute inset-x-1 -bottom-0.5 h-1 bg-mark transition-opacity duration-150 ease-run ${i === active ? 'opacity-100' : 'opacity-0'}`}
                />
              </button>
            ))}
          </div>

          <div
            id="story-panel"
            role="tabpanel"
            tabIndex={0}
            aria-labelledby={`story-tab-${story.id}`}
            className="flex grow flex-col pt-8 lg:pt-12"
          >
            <h3 className="type-display text-[clamp(1.5rem,2.9vw,2.75rem)] leading-none">{story.title}</h3>
            <ol className="mt-8 grid gap-8 md:mt-auto md:pt-10 lg:gap-10">
              {story.steps.map((step, i) => (
                <li key={step.when} className="grid gap-x-8 gap-y-1 sm:grid-cols-[7rem_minmax(0,1fr)]">
                  <span className="type-label text-xl">{step.when}</span>
                  <p className="max-w-[46ch] text-lg text-soft">{step.what}</p>
                  <div aria-hidden="true" className="mt-3 h-3 overflow-hidden sm:col-span-2">
                    <motion.div
                      key={story.id}
                      initial={{ x: '-100%' }}
                      whileInView={{ x: 0 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1], delay: i * 0.05 }}
                      className={`h-full pr-1 ${LANES[i]}`}
                    >
                      <div className="slant -ml-2 h-full bg-mark" />
                    </motion.div>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </Reveal>
    </Section>
  )
}
