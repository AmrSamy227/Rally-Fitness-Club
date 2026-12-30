'use client'

import React, { useMemo, useState } from 'react'
import { Star } from 'lucide-react'

import { branches, branchById, type BranchId } from '../shared/data/locations'
import {
  branchRatings,
  reviewCategories,
  reviews,
  successStories,
  type ReviewCategory,
} from '../shared/data/reviews'
import { Button } from '../shared/kit/Button'
import { useJoin } from '../shared/kit/join'
import { Reveal } from '../shared/kit/Reveal'
import { Section } from '../shared/kit/Section'
import { SectionHeading } from '../shared/kit/SectionHeading'
import { links } from '../shared/site/links'
import { Page } from '../shared/site/Page'

type Props = { onNavigate?: (href: string) => void }

export default function ReviewsAndStories({ onNavigate }: Props) {
  const [category, setCategory] = useState<ReviewCategory>('all')
  const [branchFilter, setBranchFilter] = useState<BranchId | 'all'>('all')
  const { joinWith } = useJoin()

  const filteredReviews = useMemo(() => {
    return reviews.filter((r) => {
      if (category !== 'all' && r.category !== category) return false
      if (branchFilter !== 'all' && r.branchId !== branchFilter) return false
      return true
    })
  }, [category, branchFilter])

  return (
    <Page page="reviews" onNavigate={onNavigate}>
      <Section id="reviews" tone="flame" edge="paper" className="pt-14 lg:pt-20">
        <SectionHeading
          as="h1"
          sectionId="reviews"
          title={
            <>
              Reviews &amp; <span className="type-outline">stories</span>
            </>
          }
          intro="First visits, coaching feedback, class atmosphere, and member journeys across every RALLY branch."
        />

        <div className="tone-ink mt-6 rounded-[3px] border-2 border-fg bg-ink p-4 text-sm sm:p-5">
          <strong className="text-flame">Preview layout — not real member testimonials.</strong>{' '}
          <span className="text-soft">
            The quotes, ratings, and journeys below are sample placeholders. Real reviews and transformation stories are
            published only after verified member submission and explicit consent.
          </span>
        </div>

        {/* Branch Rating Summary */}
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {branchRatings.map((item) => {
            const branch = branchById(item.branchId)
            if (!branch) return null
            const active = branchFilter === item.branchId
            return (
              <button
                key={item.branchId}
                type="button"
                onClick={() => setBranchFilter(active ? 'all' : item.branchId)}
                aria-pressed={active}
                className={`flex cursor-pointer flex-col justify-between rounded-[3px] border-2 border-fg p-5 text-left transition-colors duration-150 ease-run ${
                  active ? 'bg-ink text-paper' : 'bg-paper text-ink hover:bg-ink hover:text-paper'
                }`}
              >
                <div>
                  <span className="type-label text-xs uppercase opacity-75">{branch.city}</span>
                  <h2 className="type-display mt-1 text-xl">{branch.name}</h2>
                </div>
                <div className="mt-4 border-t border-line pt-3">
                  <p className="type-display flex items-center gap-1.5 text-2xl tabular-nums">
                    <Star aria-hidden="true" size={18} className="fill-current" />
                    {item.score}
                  </p>
                  <p className="mt-1 text-xs opacity-80">
                    {item.highlight} · {item.countLabel}
                  </p>
                </div>
              </button>
            )
          })}
        </div>
      </Section>

      {/* Member Feedback */}
      <Section id="feedback" tone="paper" edge="ink">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <SectionHeading
            sectionId="feedback"
            title="Member feedback"
            intro="Filter by topic or branch to see how first visits, coaches, classes, and facilities are rated."
          />
          <label className="grid gap-1.5 sm:min-w-[240px]">
            <span className="type-label text-xs uppercase text-soft">Branch</span>
            <select
              value={branchFilter}
              onChange={(e) => setBranchFilter(e.target.value as BranchId | 'all')}
              className="min-h-11 rounded-[3px] border-2 border-fg bg-paper px-3 font-semibold text-fg"
            >
              <option value="all">All branches</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div role="group" aria-label="Filter reviews by topic" className="mt-8 flex flex-wrap gap-2">
          {reviewCategories.map((cat) => {
            const active = category === cat.id
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                aria-pressed={active}
                className={`type-label min-h-11 cursor-pointer rounded-[3px] border-2 border-fg px-4 text-sm transition-colors duration-150 ease-run ${
                  active ? 'bg-ink text-paper' : 'bg-paper text-ink hover:bg-flame'
                }`}
              >
                {cat.label}
              </button>
            )
          })}
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredReviews.map((review, i) => (
            <Reveal
              key={review.id}
              order={i % 3}
              className="flex flex-col justify-between rounded-[3px] border-2 border-fg bg-paper p-6"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1" aria-label={`${review.rating} out of 5 stars`}>
                    {Array.from({ length: review.rating }).map((_, idx) => (
                      <Star key={idx} aria-hidden="true" size={15} className="fill-ink text-ink" />
                    ))}
                  </span>
                  <span className="border border-line px-2 py-0.5 text-xs font-semibold text-soft">Preview</span>
                </div>
                <h3 className="type-label mt-4 text-xl">{review.headline}</h3>
                <p className="mt-3 text-soft">“{review.quote}”</p>
              </div>

              <div className="mt-6 border-t border-line pt-4 text-xs">
                <p className="font-bold">{review.memberLabel}</p>
                <p className="text-soft">{review.context}</p>
              </div>
            </Reveal>
          ))}
        </div>

        {filteredReviews.length === 0 && (
          <p className="mt-8 border-2 border-fg p-6 text-center font-semibold">
            No sample reviews match that combination. Try selecting All branches or All feedback.
          </p>
        )}
      </Section>

      {/* Member Success Stories */}
      <Section id="success-stories" tone="ink" edge="ink">
        <SectionHeading
          sectionId="success-stories"
          title={
            <>
              Member <span className="type-outline">success stories</span>
            </>
          }
          intro="Structured around real goals, journey duration, challenges, and measurable progress — published only with member consent."
        />

        <div className="mt-10 grid gap-8 lg:grid-cols-3">
          {successStories.map((story, i) => {
            const branch = branchById(story.branchId)
            return (
              <Reveal
                key={story.id}
                order={i}
                className="flex flex-col justify-between overflow-hidden rounded-[3px] border-2 border-line bg-ink"
              >
                <div>
                  <div className="relative aspect-[16/10] overflow-hidden">
                    <img
                      src={story.image}
                      alt={story.alt}
                      className={`h-full w-full object-cover ${story.focus}`}
                      loading="lazy"
                    />
                    <span className="slant absolute top-3 left-3 bg-flame px-3 py-1 text-xs font-bold text-ink">
                      <span className="inline-block skew-x-[18deg]">{story.duration}</span>
                    </span>
                  </div>

                  <div className="p-6">
                    <p className="type-label text-xs uppercase text-flame">
                      {story.memberLabel} · {branch?.name}
                    </p>
                    <h3 className="type-display mt-2 text-2xl">{story.goal}</h3>

                    <dl className="mt-5 grid gap-3 border-t border-line pt-4 text-sm">
                      <div>
                        <dt className="type-label text-xs uppercase text-soft">Challenge</dt>
                        <dd className="mt-0.5 text-soft">{story.challenge}</dd>
                      </div>
                      <div>
                        <dt className="type-label text-xs uppercase text-soft">Experience</dt>
                        <dd className="mt-0.5 text-soft">{story.experience}</dd>
                      </div>
                      <div>
                        <dt className="type-label text-xs uppercase text-flame">Progress</dt>
                        <dd className="mt-0.5 font-semibold">{story.progress}</dd>
                      </div>
                    </dl>
                  </div>
                </div>
              </Reveal>
            )
          })}
        </div>

        <div className="mt-12 flex flex-wrap items-center justify-between gap-6 border-t border-line pt-8">
          <div>
            <h3 className="type-display text-2xl sm:text-3xl">Ready for your first visit?</h3>
            <p className="mt-1 text-soft">Book an intro session at any RALLY branch and start your own timeline.</p>
          </div>
          <div className="flex flex-wrap gap-4">
            <Button
              variant="flame"
              onClick={() => joinWith({ about: 'First visit & fitness assessment' })}
              className="min-h-12"
            >
              Book First Visit
            </Button>
            <Button href={links.locations} variant="line" className="min-h-12">
              Explore Branches
            </Button>
          </div>
        </div>
      </Section>
    </Page>
  )
}
