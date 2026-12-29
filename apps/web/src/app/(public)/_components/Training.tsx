'use client'

import React, { useRef, useState } from 'react'
import { motion } from 'framer-motion'

import { BrandButton } from '@/components/brand/BrandButton'
import { Reveal } from '@/components/brand/Reveal'
import { Section } from '@/components/brand/Section'
import { SectionHeading } from '@/components/brand/SectionHeading'
import { useTransitionNav } from '@/components/site/PageTransition'
import { routes } from '@/data/club'

const IMAGES = 'https://cdn.magicpatterns.com/patterns/generated-images/'

type Step = { label: string; href: string }

const OPTIONS: { id: string; name: string; copy: string; image: string; alt: string; next: Step; also: Step }[] = [
  {
    id: 'strength',
    name: 'Strength Training',
    copy: 'Barbells, racks and machines. Learn the big lifts properly, then add weight when you are ready for it.',
    image: `${IMAGES}f8bc2ce9-8968-4be0-a533-0b4f4b2dd0ee.jpg`,
    alt: 'A man lifting a loaded barbell in a cloud of chalk',
    next: { label: 'Ask about strength', href: '#join' },
    also: { label: 'See the gym', href: routes.facilities },
  },
  {
    id: 'cardio',
    name: 'Cardio & Endurance',
    copy: 'Run, ride or row. Build the engine that carries you through long days, long matches and long stairs.',
    image: `${IMAGES}2829b163-0d98-4ba5-93f5-19c1ce53a79f.jpg`,
    alt: 'A woman running on a treadmill with light trailing behind her',
    next: { label: 'Ask about cardio', href: '#join' },
    also: { label: 'See classes', href: routes.classes },
  },
  {
    id: 'functional',
    name: 'Functional Training',
    copy: 'Swing, carry, push and pull. Whole-body work that makes everyday movement feel lighter.',
    image: `${IMAGES}0608d8cf-fc99-4640-8fc5-dc9333dbafc4.jpg`,
    alt: 'A man swinging a kettlebell to chest height',
    next: { label: 'Ask about functional', href: '#join' },
    also: { label: 'See classes', href: routes.classes },
  },
  {
    id: 'classes',
    name: 'Group Classes',
    copy: 'One coach, one room, everybody moving. Pick a time that suits your week and let the group carry you.',
    image: `${IMAGES}600fe927-bf6f-46de-b32b-9cbd0ae5425c.jpg`,
    alt: 'Five people in a class lunging together',
    next: { label: 'See the timetable', href: routes.classes },
    also: { label: 'Ask about classes', href: '#join' },
  },
  {
    id: 'personal',
    name: 'Personal Training',
    copy: 'A trainer beside you, a plan built around your goal, and someone watching your form on every rep.',
    image: `${IMAGES}90622c2b-7068-4b82-98a3-fa9a2fcc963b.jpg`,
    alt: 'A trainer guiding a member through a dumbbell squat',
    next: { label: 'Ask for a trainer', href: '#join' },
    also: { label: 'Meet the trainers', href: routes.trainers },
  },
]

export function Training() {
  const [active, setActive] = useState(0)
  const tabs = useRef<(HTMLButtonElement | null)[]>([])
  const navigate = useTransitionNav()

  const onKeyDown = (event: React.KeyboardEvent) => {
    const last = OPTIONS.length - 1
    const keyMap: Record<string, number> = {
      ArrowDown: active === last ? 0 : active + 1,
      ArrowRight: active === last ? 0 : active + 1,
      ArrowUp: active === 0 ? last : active - 1,
      ArrowLeft: active === 0 ? last : active - 1,
      Home: 0,
      End: last,
    }
    const to = keyMap[event.key]
    if (to === undefined) return
    event.preventDefault()
    setActive(to)
    tabs.current[to]?.focus()
  }

  return (
    <Section id="training" tone="flame" edge="paper">
      <SectionHeading
        sectionId="training"
        title="Choose how you move"
        intro="Stick with one or mix them through the week. Pick an option to see what it feels like."
      />
      <Reveal className="mt-10 grid gap-8 lg:mt-16 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-x-12">
        <div
          role="tablist"
          aria-label="Training options"
          onKeyDown={onKeyDown}
          className="flex flex-wrap gap-2 px-1 lg:flex-col lg:flex-nowrap lg:justify-center lg:gap-2"
        >
          {OPTIONS.map((option, i) => {
            const on = i === active
            return (
              <button
                key={option.id}
                ref={(element) => {
                  tabs.current[i] = element
                }}
                type="button"
                role="tab"
                id={`training-tab-${option.id}`}
                aria-controls={`training-panel-${option.id}`}
                aria-selected={on}
                tabIndex={on ? 0 : -1}
                onClick={() => setActive(i)}
                className={`group/tab type-label relative isolate flex min-h-9 cursor-pointer items-center px-3 py-1.5 text-left text-xs whitespace-nowrap transition-colors duration-150 ease-run sm:min-h-10 sm:px-3.5 sm:text-sm lg:type-display lg:min-h-[4.5rem] lg:px-5 lg:text-[clamp(1.25rem,2vw,1.75rem)] ${on ? 'text-paper' : 'text-ink'}`}
              >
                <span
                  aria-hidden="true"
                  className="slant absolute inset-0 -z-10 overflow-hidden rounded-[3px] border-2 border-ink lg:border-0"
                >
                  <span className="absolute inset-0 bg-ink/10 opacity-0 transition-opacity duration-150 ease-run group-hover/tab:opacity-100" />
                  <span
                    className={`absolute inset-0 bg-ink transition-transform duration-200 ease-run motion-reduce:transition-none ${on ? 'translate-x-0' : '-translate-x-[101%]'}`}
                  />
                </span>
                {option.name}
              </button>
            )
          })}
        </div>

        <div className="min-w-0">
          <div className="relative aspect-3/2 overflow-hidden bg-ink [clip-path:polygon(21.7%_0,100%_0,78.3%_100%,0_100%)]">
            {OPTIONS.map((option, i) => (
              <motion.img
                key={option.id}
                src={option.image}
                alt={option.alt}
                aria-hidden={i !== active}
                loading="lazy"
                initial={false}
                animate={{ opacity: i === active ? 1 : 0, x: i === active ? '0%' : '-8%' }}
                transition={{ duration: 0.3, ease: [0.23, 1, 0.32, 1] }}
                className="absolute inset-0 size-full object-cover"
              />
            ))}
          </div>

          <div className="mt-7 grid">
            {OPTIONS.map((option, i) => (
              <div
                key={option.id}
                role="tabpanel"
                id={`training-panel-${option.id}`}
                aria-labelledby={`training-tab-${option.id}`}
                className={`col-start-1 row-start-1 flex flex-col justify-between gap-6 ${i === active ? '' : 'invisible'}`}
              >
                <p className="max-w-[56ch] text-lg text-fg">{option.copy}</p>
                <div className="flex flex-col gap-3 px-2 sm:flex-row sm:gap-5">
                  <BrandButton
                    size="lg"
                    href={option.next.href}
                    onClick={(e) => {
                      e.preventDefault()
                      navigate(option.next.href)
                    }}
                  >
                    {option.next.label}
                  </BrandButton>
                  <BrandButton
                    size="lg"
                    variant="line"
                    href={option.also.href}
                    onClick={(e) => {
                      e.preventDefault()
                      navigate(option.also.href)
                    }}
                  >
                    {option.also.label}
                  </BrandButton>
                </div>
              </div>
            ))}
          </div>
        </div>
      </Reveal>
    </Section>
  )
}
