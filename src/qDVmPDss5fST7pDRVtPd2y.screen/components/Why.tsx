import React, { useRef } from 'react'
import { motion, useReducedMotion, useScroll } from 'framer-motion'

import { Button } from '../../shared/kit/Button'
import { useJoin } from '../../shared/kit/join'
import { Reveal } from '../../shared/kit/Reveal'
import { Container, Section } from '../../shared/kit/Section'
import { SectionHeading } from '../../shared/kit/SectionHeading'

/** The club's five advantages, told in the order a newcomer meets them. */
export function Why() {
  const { joinWith } = useJoin()
  const track = useRef<HTMLDivElement>(null)
  const still = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: track, offset: ['start 0.9', 'end 0.7'] })

  return (
    <Section id="why" tone="paper" edge="ink" contained={false}>
      <Container>
        <SectionHeading
          sectionId="why"
          title="You will feel it on day one"
          intro="What makes Rally different is easier to walk through than to list. This is how a first visit goes."
          action={
            <Button size="lg" className="mx-2" onClick={() => joinWith({ about: 'A first visit' })}>
              Plan a first visit
            </Button>
          }
        />
      </Container>

      <img
        src="https://cdn.magicpatterns.com/patterns/generated-images/3a2773d4-53b6-42d1-93ba-879a532c5181.jpg"
        alt="Four people laughing and sharing a high five after training"
        loading="lazy"
        className="mt-10 block aspect-4/3 w-full object-cover object-right sm:aspect-video sm:[clip-path:polygon(18.3%_0,100%_0,100%_100%,0_100%)] lg:mt-16 lg:aspect-21/9 lg:[clip-path:polygon(13.9%_0,100%_0,100%_100%,0_100%)]"
      />

      <Container className="mt-12 lg:mt-14">
        <div ref={track} className="relative">
          {/* The track: down the side on phones and tablets, across the page on desktop. */}
          <div aria-hidden="true" className="absolute inset-y-0 left-[7px] w-1 bg-line lg:hidden">
            <motion.div style={still ? undefined : { scaleY: scrollYProgress }} className="size-full origin-top bg-flame" />
          </div>
          <div aria-hidden="true" className="absolute inset-x-0 top-[10px] hidden h-1 bg-line lg:block">
            <motion.div style={still ? undefined : { scaleX: scrollYProgress }} className="size-full origin-left bg-flame" />
          </div>

          <ol className="relative grid gap-10 lg:grid-cols-5 lg:gap-6">
            {STOPS.map((stop, i) => (
              <li key={stop.moment}>
                <Reveal
                  order={i}
                  className="grid grid-cols-[18px_minmax(0,1fr)] gap-x-6 md:grid-cols-[18px_minmax(0,2fr)_minmax(0,3fr)] lg:block"
                >
                  <span aria-hidden="true" className="slant block h-6 w-[18px] bg-ink" />
                  <h3 className="lg:mt-6">
                    <span className="type-display block text-[1.75rem] xl:text-[2rem]">{stop.moment}</span>
                    <span className="type-label mt-2 block text-lg leading-snug">{stop.reason}</span>
                  </h3>
                  <p className="col-start-2 mt-2 max-w-[48ch] text-soft md:col-start-3 md:mt-0 lg:mt-2">{stop.copy}</p>
                </Reveal>
              </li>
            ))}
          </ol>
        </div>
      </Container>
    </Section>
  )
}

const STOPS = [
  {
    moment: 'Walk in',
    reason: 'A welcoming place',
    copy: 'Someone says hello and shows you around. Nobody expects you to know it all.',
  },
  {
    moment: 'Talk',
    reason: 'Qualified trainers',
    copy: 'Tell a trainer what you want to change. They help you find a sensible start.',
  },
  {
    moment: 'Lift',
    reason: 'Professional equipment',
    copy: 'Train on kit made for serious work, with help setting it up for your body.',
  },
  {
    moment: 'Switch',
    reason: 'More than one way to train',
    copy: 'Weights today, a class on Thursday. Change the plan and keep the habit.',
  },
  {
    moment: 'Stay',
    reason: 'A community behind you',
    copy: 'Faces become names. That is usually what brings people back.',
  },
]
