'use client'

import React, { useState } from 'react'

import { BrandButton } from '@/components/brand/BrandButton'
import { Reveal } from '@/components/brand/Reveal'
import { Section } from '@/components/brand/Section'
import { SectionHeading } from '@/components/brand/SectionHeading'
import { useTransitionNav } from '@/components/site/PageTransition'
import { routes } from '@/data/club'

const image = (id: string) => `https://cdn.magicpatterns.com/patterns/generated-images/${id}.jpg`

const ZONES = [
  {
    id: 'strength',
    name: 'Strength floor',
    about: 'Racks, barbells and a long wall of dumbbells, with room to lift properly.',
    alt: 'A lifter mid-deadlift on a gym floor lined with racks and dumbbells',
    src: image('ae01c164-d35b-475a-bb95-564a479f8210'),
    focus: '71% 50%',
  },
  {
    id: 'cardio',
    name: 'Cardio deck',
    about: 'A line of treadmills by the windows. Run easy, run hard, run side by side.',
    alt: 'Two people running on a long row of treadmills beside tall windows',
    src: image('042b0bb0-8d56-48b2-b3fd-06824a9f322a'),
    focus: '62% 50%',
  },
  {
    id: 'functional',
    name: 'Functional zone',
    about: 'Turf, sleds, kettlebells and a rig. This is where the noise comes from.',
    alt: 'A woman driving a weighted sled along a strip of turf',
    src: image('5dea13f6-63d9-4481-8ca5-32c27cc96034'),
    focus: '50% 50%',
  },
  {
    id: 'cycling',
    name: 'Cycling room',
    about: 'Lights low, music up, everyone climbing the same hill.',
    alt: 'Riders silhouetted against orange light in a dark cycling studio',
    src: image('538adad2-b769-491f-ae44-588b4e9df6ba'),
    focus: '53% 50%',
  },
  {
    id: 'studio',
    name: 'Studio',
    about: 'Wooden floor, soft light and enough quiet to hear yourself breathe.',
    alt: 'A yoga group holding warrior pose in a sunlit studio',
    src: image('0d34a604-f901-4940-a0d9-62dc127ca72e'),
    focus: '36% 50%',
  },
  {
    id: 'changing',
    name: 'Changing rooms',
    about: 'Drop your bag, lace up, and head back out to your day feeling fresh.',
    alt: 'Towels, a bottle and training shoes on a bench in front of dark lockers',
    src: image('3dd2bcd7-ab96-4ee9-92ed-2bfa060de9a8'),
    focus: '44% 50%',
  },
]

export function Facilities() {
  const [active, setActive] = useState(0)
  const navigate = useTransitionNav()
  const zone = ZONES[active] ?? ZONES[0]!

  return (
    <Section id="facilities" tone="ink" edge="paper">
      <SectionHeading
        sectionId="facilities"
        title="Walk the floor"
        intro="Six rooms built for different kinds of effort, from heavy barbells to quiet recovery."
        action={
          <BrandButton
            href={routes.facilities}
            variant="line"
            onClick={(e) => {
              e.preventDefault()
              navigate(routes.facilities)
            }}
          >
            Explore all facilities
          </BrandButton>
        }
      />

      <Reveal className="mt-10 grid gap-6 lg:mt-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:items-stretch">
        <div role="tablist" aria-label="Club zones" className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-1">
          {ZONES.map((item, i) => {
            const on = i === active
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => setActive(i)}
                className={`type-label flex min-h-12 cursor-pointer items-center justify-between rounded-[3px] border px-4 text-left text-sm transition-colors sm:text-base ${
                  on
                    ? 'border-flame bg-flame text-ink'
                    : 'border-line bg-ink text-paper hover:border-flame hover:text-flame'
                }`}
              >
                <span>{item.name}</span>
                <span className="hidden text-xs tabular-nums opacity-70 lg:inline">0{i + 1}</span>
              </button>
            )
          })}
        </div>

        <div className="flex flex-col overflow-hidden rounded-[3px] border border-line bg-ink">
          <div className="relative aspect-[16/10] w-full overflow-hidden bg-graphite">
            <img
              src={zone.src}
              alt={zone.alt}
              style={{ objectPosition: zone.focus }}
              loading="lazy"
              className="size-full object-cover transition-transform duration-300"
            />
          </div>
          <div className="flex flex-col gap-2 p-6 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-flame">Zone 0{active + 1}</p>
              <h3 className="type-display mt-1 text-2xl sm:text-3xl">{zone.name}</h3>
            </div>
            <p className="max-w-[44ch] text-soft">{zone.about}</p>
          </div>
        </div>
      </Reveal>
    </Section>
  )
}
