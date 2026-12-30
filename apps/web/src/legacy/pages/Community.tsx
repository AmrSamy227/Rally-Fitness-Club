'use client'

import React, { useMemo, useState } from 'react'
import { ArrowUpRight, Calendar, ChevronDown, ChevronUp, Clock, MapPin, MessageCircle } from 'lucide-react'

import {
  clubMoments,
  communityAnnouncements,
  communityEvents,
  editorialStories,
  eventCategories,
  eventInquiryWhatsapp,
  type CommunityEvent,
  type EventCategory,
} from '../shared/data/community'
import { Button } from '../shared/kit/Button'
import { useJoin } from '../shared/kit/join'
import { Reveal } from '../shared/kit/Reveal'
import { Section } from '../shared/kit/Section'
import { SectionHeading } from '../shared/kit/SectionHeading'
import { links } from '../shared/site/links'
import { Page } from '../shared/site/Page'

type Props = { onNavigate?: (href: string) => void }

export default function Community({ onNavigate }: Props) {
  const [category, setCategory] = useState<EventCategory>('All')
  const [statusFilter, setStatusFilter] = useState<'All' | 'Upcoming' | 'Completed'>('All')
  const [openEventId, setOpenEventId] = useState<string | null>(null)
  const [openStoryId, setOpenStoryId] = useState<string | null>(editorialStories[0].id)
  const { joinWith } = useJoin()

  const featuredEvent = communityEvents.find((e) => e.featured) ?? communityEvents[0]

  const filteredEvents = useMemo(() => {
    return communityEvents.filter((ev) => {
      if (category !== 'All' && ev.category !== category) return false
      if (statusFilter !== 'All' && ev.status !== statusFilter) return false
      return true
    })
  }, [category, statusFilter])

  const upcomingEvents = filteredEvents.filter((e) => e.status === 'Upcoming')
  const pastEvents = filteredEvents.filter((e) => e.status === 'Completed')

  return (
    <Page page="community" onNavigate={onNavigate}>
      {/* 1. Community & Club Life */}
      <Section id="community" tone="flame" edge="paper" className="pt-14 lg:pt-20">
        <SectionHeading
          as="h1"
          sectionId="community"
          title={
            <>
              Stronger <span className="type-outline">together</span>
            </>
          }
          intro="Inside RALLY beyond the sets and reps — weekend run clubs, open workshops, group sessions, and the people who make the floor feel alive."
          action={
            <div className="flex flex-wrap gap-3">
              <Button href="#events" variant="ink" size="lg">
                Events &amp; Workshops
              </Button>
              <Button href="#stories" variant="line" size="lg">
                Success Stories
              </Button>
            </div>
          }
        />

        {/* Announcements strip */}
        <div className="mt-10 grid gap-4 md:grid-cols-3 lg:mt-12">
          {communityAnnouncements.map((item) => (
            <article key={item.id} className="tone-ink rounded-[3px] border-2 border-fg bg-ink p-5">
              <span className="type-label text-xs uppercase text-flame">{item.label}</span>
              <h2 className="type-display mt-1.5 text-xl">{item.title}</h2>
              <p className="mt-2 text-sm text-soft">{item.detail}</p>
            </article>
          ))}
        </div>

        {/* Editorial Club Life Photography Grid */}
        <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {clubMoments.map((moment, i) => (
            <Reveal
              key={moment.id}
              order={i}
              className="group flex flex-col justify-between overflow-hidden rounded-[3px] border-2 border-fg bg-paper text-ink"
            >
              <div className="relative aspect-[4/3] overflow-hidden bg-ink">
                <img
                  src={moment.image}
                  alt={moment.alt}
                  style={{ objectPosition: moment.focus }}
                  className="h-full w-full object-cover transition-transform duration-300 ease-run group-hover:scale-105"
                  loading="lazy"
                />
                <span className="slant absolute top-3 left-3 bg-flame px-3 py-1 text-xs font-bold text-ink">
                  <span className="inline-block skew-x-[18deg]">{moment.tag}</span>
                </span>
              </div>
              <div className="p-5">
                <h3 className="type-display text-xl">{moment.title}</h3>
                <p className="mt-1.5 text-sm text-soft">{moment.caption}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </Section>

      {/* 2. Events & Workshops (Informational & Promotional Only) */}
      <Section id="events" tone="paper" edge="ink">
        <SectionHeading
          sectionId="events"
          title={
            <>
              Events &amp; <span className="type-outline">workshops</span>
            </>
          }
          intro="Upcoming club days, nutrition workshops, and highlights from recent RALLY gatherings. Demo schedule — reach out to our team for upcoming dates."
        />

        {/* Featured Upcoming Event */}
        <article className="tone-ink mt-10 grid overflow-hidden rounded-[3px] border-2 border-fg bg-ink lg:mt-12 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
          <div className="relative aspect-[16/10] overflow-hidden lg:aspect-auto">
            <img
              src={featuredEvent.image}
              alt={featuredEvent.alt}
              style={{ objectPosition: featuredEvent.focus }}
              className="h-full w-full object-cover"
            />
            <span className="slant absolute top-4 left-4 bg-flame px-3 py-1 text-xs font-bold uppercase text-ink">
              <span className="inline-block skew-x-[18deg]">Featured · {featuredEvent.status}</span>
            </span>
          </div>

          <div className="flex flex-col justify-between p-6 sm:p-8 lg:p-10">
            <div>
              <span className="type-label text-xs uppercase text-flame">{featuredEvent.category}</span>
              <h3 className="type-display mt-2 text-2xl sm:text-4xl">{featuredEvent.title}</h3>
              <p className="mt-3 text-soft">{featuredEvent.summary}</p>

              <dl className="mt-5 grid gap-2 border-t border-line pt-4 text-sm">
                <div className="flex items-center gap-2">
                  <Calendar aria-hidden="true" size={16} className="shrink-0 text-flame" />
                  <dd className="font-semibold">{featuredEvent.date}</dd>
                </div>
                <div className="flex items-center gap-2">
                  <Clock aria-hidden="true" size={16} className="shrink-0 text-flame" />
                  <dd className="text-soft">{featuredEvent.time}</dd>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin aria-hidden="true" size={16} className="shrink-0 text-flame" />
                  <dd className="text-soft">{featuredEvent.branch}</dd>
                </div>
              </dl>

              <ul className="mt-4 grid gap-1.5 border-t border-line pt-4 text-xs text-soft">
                {featuredEvent.details.map((line) => (
                  <li key={line}>• {line}</li>
                ))}
              </ul>
            </div>

            <div className="mt-6 flex flex-wrap gap-3 pt-2">
              <Button
                variant="flame"
                onClick={() => joinWith({ about: `Event inquiry: ${featuredEvent.title}` })}
                className="min-h-11"
              >
                Ask About This Event
              </Button>
              <a
                href={eventInquiryWhatsapp(featuredEvent)}
                target="_blank"
                rel="noreferrer"
                className="type-label inline-flex min-h-11 items-center gap-1.5 rounded-[3px] border border-line px-4 text-sm text-paper hover:border-flame hover:text-flame"
              >
                <MessageCircle aria-hidden="true" size={16} />
                WhatsApp
              </a>
            </div>
          </div>
        </article>

        {/* Filters */}
        <div className="mt-10 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div role="group" aria-label="Filter events by category" className="flex flex-wrap gap-2">
            {eventCategories.map((cat) => {
              const active = category === cat
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  aria-pressed={active}
                  className={`type-label min-h-10 cursor-pointer rounded-[3px] border-2 border-fg px-3.5 text-xs transition-colors duration-150 ${
                    active ? 'bg-ink text-paper' : 'bg-paper text-ink hover:bg-flame'
                  }`}
                >
                  {cat}
                </button>
              )
            })}
          </div>

          <div role="group" aria-label="Filter events by status" className="flex gap-2">
            {(['All', 'Upcoming', 'Completed'] as const).map((st) => {
              const active = statusFilter === st
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  aria-pressed={active}
                  className={`type-label min-h-10 cursor-pointer rounded-[3px] border border-fg px-3 text-xs uppercase ${
                    active ? 'bg-flame text-ink' : 'bg-paper text-ink hover:bg-ink hover:text-paper'
                  }`}
                >
                  {st}
                </button>
              )
            })}
          </div>
        </div>

        {/* Upcoming Events */}
        {upcomingEvents.length > 0 && (
          <div className="mt-10">
            <h3 className="type-display border-b-2 border-fg pb-3 text-2xl">Upcoming events</h3>
            <div className="mt-6 grid gap-6 md:grid-cols-2">
              {upcomingEvents.map((ev, i) => (
                <EventCard
                  key={ev.id}
                  event={ev}
                  order={i}
                  expanded={openEventId === ev.id}
                  onToggle={() => setOpenEventId((curr) => (curr === ev.id ? null : ev.id))}
                  onAsk={() => joinWith({ about: `Event inquiry: ${ev.title}` })}
                />
              ))}
            </div>
          </div>
        )}

        {/* Past Events Gallery */}
        {pastEvents.length > 0 && (
          <div className="mt-12">
            <h3 className="type-display border-b-2 border-fg pb-3 text-2xl">Past events &amp; highlights</h3>
            <div className="mt-6 grid gap-6 md:grid-cols-3">
              {pastEvents.map((ev, i) => (
                <EventCard
                  key={ev.id}
                  event={ev}
                  order={i}
                  expanded={openEventId === ev.id}
                  onToggle={() => setOpenEventId((curr) => (curr === ev.id ? null : ev.id))}
                  onAsk={() => joinWith({ about: `Future edition of: ${ev.title}` })}
                />
              ))}
            </div>
          </div>
        )}

        {filteredEvents.length === 0 && (
          <p className="mt-8 border-2 border-fg p-6 text-center font-semibold">
            No events match that filter. Try choosing All categories.
          </p>
        )}
      </Section>

      {/* 3. Member Success Stories (Editorial) */}
      <Section id="stories" tone="ink" edge="ink">
        <SectionHeading
          sectionId="stories"
          title={
            <>
              Member <span className="type-outline">stories</span>
            </>
          }
          intro="Editorial journeys highlighting consistency, coaching support, and real milestones inside RALLY."
        />

        <div className="mt-6 rounded-[3px] border border-line bg-ink p-4 text-xs text-soft sm:text-sm">
          <strong className="text-flame">Sample / Demo Content Notice:</strong> The stories and photography below are
          illustrative placeholders showing how RALLY presents member journeys. Real member stories and before/after
          images are only published with explicit member consent.
        </div>

        <div className="mt-10 grid gap-8 lg:grid-cols-3">
          {editorialStories.map((story, i) => {
            const expanded = openStoryId === story.id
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
                      style={{ objectPosition: story.focus }}
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                    <span className="slant absolute top-3 left-3 bg-flame px-3 py-1 text-xs font-bold text-ink">
                      <span className="inline-block skew-x-[18deg]">{story.duration}</span>
                    </span>
                  </div>

                  <div className="p-6">
                    <p className="type-label text-xs uppercase text-flame">
                      {story.displayName} · {story.branch}
                    </p>
                    <h3 className="type-display mt-2 text-2xl">{story.headline}</h3>
                    <p className="mt-3 text-sm text-soft">{story.intro}</p>

                    <blockquote className="mt-4 border-l-2 border-flame pl-3 text-sm italic text-paper">
                      “{story.quote}”
                    </blockquote>

                    {expanded && (
                      <dl className="mt-5 grid gap-3 border-t border-line pt-4 text-sm">
                        <div>
                          <dt className="type-label text-xs uppercase text-soft">Goal</dt>
                          <dd className="mt-0.5 text-soft">{story.goal}</dd>
                        </div>
                        <div>
                          <dt className="type-label text-xs uppercase text-soft">The Journey</dt>
                          <dd className="mt-0.5 text-soft">{story.experience}</dd>
                        </div>
                        <div>
                          <dt className="type-label text-xs uppercase text-flame">Milestone</dt>
                          <dd className="mt-0.5 font-semibold">{story.milestone}</dd>
                        </div>
                      </dl>
                    )}
                  </div>
                </div>

                <div className="border-t border-line px-6 py-4">
                  <button
                    type="button"
                    onClick={() => setOpenStoryId((curr) => (curr === story.id ? null : story.id))}
                    aria-expanded={expanded}
                    className="type-label inline-flex min-h-10 w-full cursor-pointer items-center justify-between text-sm text-paper hover:text-flame"
                  >
                    <span>{expanded ? 'Hide full story' : 'Read full story'}</span>
                    {expanded ? <ChevronUp aria-hidden="true" size={18} /> : <ChevronDown aria-hidden="true" size={18} />}
                  </button>
                </div>
              </Reveal>
            )
          })}
        </div>

        <div className="mt-12 flex flex-wrap items-center justify-between gap-6 border-t border-line pt-8">
          <div>
            <h3 className="type-display text-2xl sm:text-3xl">Want to visit the club?</h3>
            <p className="mt-1 text-soft">Explore our proposed branches or ask our team about upcoming community days.</p>
          </div>
          <div className="flex flex-wrap gap-4">
            <Button href={links.contact} variant="flame" className="min-h-12">
              Contact &amp; Join
            </Button>
            <Button href={links.locations} variant="line" className="min-h-12">
              Our Locations
            </Button>
          </div>
        </div>
      </Section>
    </Page>
  )
}

function EventCard({
  event,
  order,
  expanded,
  onToggle,
  onAsk,
}: {
  event: CommunityEvent
  order: number
  expanded: boolean
  onToggle: () => void
  onAsk: () => void
}) {
  return (
    <Reveal order={order % 3} className="flex flex-col justify-between rounded-[3px] border-2 border-fg bg-paper">
      <div>
        <div className="relative aspect-[16/10] overflow-hidden bg-ink">
          <img
            src={event.image}
            alt={event.alt}
            style={{ objectPosition: event.focus }}
            className="h-full w-full object-cover"
            loading="lazy"
          />
          <span
            className={`slant absolute top-3 left-3 px-3 py-1 text-xs font-bold uppercase ${
              event.status === 'Upcoming' ? 'bg-flame text-ink' : 'bg-ink text-paper'
            }`}
          >
            <span className="inline-block skew-x-[18deg]">{event.status}</span>
          </span>
        </div>

        <div className="p-6">
          <span className="type-label text-xs uppercase text-soft">{event.category}</span>
          <h4 className="type-display mt-1.5 text-2xl">{event.title}</h4>
          <p className="mt-2 text-sm text-soft">{event.summary}</p>

          <div className="mt-4 grid gap-1.5 border-t border-line pt-3 text-xs font-semibold">
            <p className="flex items-center gap-1.5">
              <Calendar aria-hidden="true" size={14} />
              <span>
                {event.date} · {event.time}
              </span>
            </p>
            <p className="flex items-center gap-1.5 text-soft">
              <MapPin aria-hidden="true" size={14} />
              <span>{event.branch}</span>
            </p>
          </div>

          {expanded && (
            <div className="mt-4 border-t border-line pt-4">
              <ul className="grid gap-1.5 text-xs text-soft">
                {event.details.map((d) => (
                  <li key={d}>• {d}</li>
                ))}
              </ul>
              <div className="mt-4 flex flex-wrap gap-3">
                <Button variant="flame" onClick={onAsk} className="min-h-10 px-4 text-xs">
                  Inquire
                </Button>
                <a
                  href={eventInquiryWhatsapp(event)}
                  target="_blank"
                  rel="noreferrer"
                  className="type-label inline-flex min-h-10 items-center gap-1 text-xs underline underline-offset-4"
                >
                  WhatsApp <ArrowUpRight aria-hidden="true" size={14} />
                </a>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="border-t border-line px-6 py-3">
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={expanded}
          className="type-label inline-flex min-h-10 w-full cursor-pointer items-center justify-between text-xs uppercase hover:text-flame"
        >
          <span>{expanded ? 'Hide event details' : 'View event details'}</span>
          {expanded ? <ChevronUp aria-hidden="true" size={16} /> : <ChevronDown aria-hidden="true" size={16} />}
        </button>
      </div>
    </Reveal>
  )
}
