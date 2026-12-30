'use client'

import React from 'react'

import { classTypes, coachesOfClass, type ClassTypeId } from '../../shared/data/schedule'
import { Button } from '../../shared/kit/Button'
import { useJoin } from '../../shared/kit/join'
import { Container, Section, type Tone } from '../../shared/kit/Section'
import { links } from '../../shared/site/links'
import { Effort } from './Effort'
import { categories, guide, levelRange, type CategoryId } from './guide'

type Props = {
  category: CategoryId
  /** The same colour the category has in the timetable. */
  tone: Tone
  edge: Tone
  /** Picture on the left instead. */
  flip?: boolean
  onShow: (type: ClassTypeId) => void
}

export function CategoryBand({ category, tone, edge, flip, onShow }: Props) {
  const { joinWith } = useJoin()
  const { name, about, image, alt, focus } = categories.find((c) => c.id === category)!
  const sectionId = `${category}-classes`
  return (
    <Section id={sectionId} tone={tone} edge={edge} contained={false} className="pt-0 lg:pt-0">
      <div className="lg:relative">
        <div
          className={`h-56 overflow-hidden sm:h-80 lg:absolute lg:inset-y-0 lg:h-auto lg:w-[56%] ${flip ? 'lg:left-0 lg:[clip-path:polygon(0_0,100%_0,calc(100%-7.5rem)_100%,0_100%)]' : 'lg:right-0 lg:[clip-path:polygon(7.5rem_0,100%_0,100%_100%,0_100%)]'}`}
        >
          <img
            src={image}
            alt={alt}
            loading="lazy"
            className="h-full w-full object-cover"
            style={{ objectPosition: focus }}
          />
        </div>
        <Container className="lg:flex lg:h-[23rem] lg:items-center">
          <div className={`pt-10 lg:w-[38%] lg:pt-0 ${flip ? 'lg:ml-auto' : ''}`}>
            <h2 id={`${sectionId}-title`} className="type-display text-[clamp(2.125rem,4.6vw,4rem)]">
              {name}
            </h2>
            <p className="mt-4 max-w-[36ch] text-lg text-soft">{about}</p>
          </div>
        </Container>
      </div>

      <Container className="mt-10 grid gap-x-16 gap-y-14 lg:mt-14 lg:grid-cols-2 lg:gap-y-0 xl:gap-x-24">
        {classTypes
          .filter((t) => guide[t.id].category === category)
          .map((t) => (
            <article
              key={t.id}
              aria-labelledby={`about-${t.id}`}
              className="grid content-start gap-y-4 lg:row-span-5 lg:grid-rows-subgrid lg:gap-y-5"
            >
              <Effort effort={guide[t.id].effort} feel={guide[t.id].feel} />
              <h3 id={`about-${t.id}`} className="type-display self-end text-[clamp(1.5rem,2.5vw,2.25rem)]">
                {t.name}
              </h3>
              <p className="max-w-[56ch]">
                {t.about} {guide[t.id].plan}
              </p>
              <dl className="grid grid-cols-[5rem_minmax(0,1fr)] content-start gap-y-1">
                <dt className="flex min-h-8 items-center text-soft">Level</dt>
                <dd className="flex min-h-8 items-center font-semibold">{levelRange(t.id)}</dd>
                <dt className="flex min-h-8 items-center text-soft">Coach</dt>
                <dd className="flex min-h-8 flex-wrap items-center gap-x-4">
                  {coachesOfClass(t.id).map((c) => (
                    <a
                      key={c.id}
                      href={links.trainer(c.id)}
                      className="font-semibold underline underline-offset-4 hover:decoration-2"
                    >
                      {c.first} {c.last}
                    </a>
                  ))}
                </dd>
              </dl>
              <div className="mt-1 flex flex-wrap items-center gap-x-7 gap-y-2 pl-2">
                <Button onClick={() => onShow(t.id)} aria-label={`See ${t.name} in the week`}>
                  See it in the week
                </Button>
                <button
                  type="button"
                  aria-label={`Ask about ${t.name}`}
                  onClick={() => joinWith({ about: t.name })}
                  className="min-h-11 cursor-pointer font-semibold underline underline-offset-4 hover:decoration-2"
                >
                  Ask about it
                </button>
              </div>
            </article>
          ))}
      </Container>
    </Section>
  )
}
