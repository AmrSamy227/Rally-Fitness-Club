import React, { useRef, useState } from 'react'
import { motion } from 'framer-motion'

import { training, type Step } from '../../shared/data/training'
import { Button } from '../../shared/kit/Button'
import { useJoin } from '../../shared/kit/join'
import { Reveal } from '../../shared/kit/Reveal'
import { Section } from '../../shared/kit/Section'
import { SectionHeading } from '../../shared/kit/SectionHeading'

/** Five names, one leaning stage. On phones and tablets the names wrap above it, so all five stay in view. */
export function Training() {
  const [active, setActive] = useState(0)
  const tabs = useRef<(HTMLButtonElement | null)[]>([])

  const onKeyDown = (event: React.KeyboardEvent) => {
    const last = training.length - 1
    const to = {
      ArrowDown: active === last ? 0 : active + 1,
      ArrowRight: active === last ? 0 : active + 1,
      ArrowUp: active === 0 ? last : active - 1,
      ArrowLeft: active === 0 ? last : active - 1,
      Home: 0,
      End: last,
    }[event.key]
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
          {training.map((option, i) => {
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
            {training.map((option, i) => (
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

          {/* Every panel shares one cell, so changing option never moves the page. */}
          <div className="mt-7 grid">
            {training.map((option, i) => (
              <div
                key={option.id}
                role="tabpanel"
                id={`training-panel-${option.id}`}
                aria-labelledby={`training-tab-${option.id}`}
                className={`col-start-1 row-start-1 flex flex-col justify-between gap-6 ${i === active ? '' : 'invisible'}`}
              >
                <p className="max-w-[56ch] text-lg text-fg">{option.copy}</p>
                <div className="flex flex-col gap-3 px-2 sm:flex-row sm:gap-5">
                  <StepButton step={option.next} />
                  <StepButton step={option.also} second />
                </div>
              </div>
            ))}
          </div>
        </div>
      </Reveal>
    </Section>
  )
}

function StepButton({ step, second = false }: { step: Step; second?: boolean }) {
  const { joinWith } = useJoin()
  const look = { size: 'lg', variant: second ? 'line' : 'mark' } as const
  if (step.href) {
    return (
      <Button {...look} href={step.href}>
        {step.label}
      </Button>
    )
  }
  return (
    <Button {...look} onClick={() => joinWith({ about: step.about })}>
      {step.label}
    </Button>
  )
}
