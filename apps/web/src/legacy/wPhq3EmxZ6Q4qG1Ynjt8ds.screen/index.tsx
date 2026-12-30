'use client'

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'

import { classTypes, slots, today, type ClassTypeId, type Slot } from '../shared/data/schedule'
import { goTo } from '../shared/kit/scroll'
import { Section } from '../shared/kit/Section'
import { SectionHeading } from '../shared/kit/SectionHeading'
import { Page } from '../shared/site/Page'
import { CategoryBand } from './components/CategoryBand'
import { DayLanes } from './components/DayLanes'
import { Filters } from './components/Filters'
import { categoryOf, levelOf, type CategoryId, type Level } from './components/guide'
import { LevelRamp } from './components/LevelRamp'
import { WeekTrack } from './components/WeekTrack'

type Props = Partial<typeof args> & { onNavigate?: (href: string) => void }

export default function Classes(props: Props) {
  const { classType, category: startCategory, level: startLevel, openClass, onNavigate } = { ...args, ...props }
  const [category, setCategory] = useState<CategoryId | null>(null)
  const [level, setLevel] = useState<Level | null>(null)
  const [type, setType] = useState<ClassTypeId | null>(null)
  const [day, setDay] = useState(today)
  const [openId, setOpenId] = useState<string | null>(null)
  const pinned = useRef<{ element: HTMLElement; top: number } | null>(null)

  // A link such as "Yoga classes" arrives with that class picked, also when already on this page.
  useEffect(() => {
    const linked = classTypes.find((t) => t.id === classType)?.id ?? null
    setType(linked)
    if (linked) {
      const runs = slots.filter((s) => s.type === linked)
      setDay((runs.find((s) => s.day >= today()) ?? runs[0])?.day ?? today())
    }
    setCategory((startCategory || null) as CategoryId | null)
    setLevel((startLevel || null) as Level | null)
    const slot = slots.find((s) => s.id === openClass)
    setOpenId(slot?.id ?? null)
    if (slot) setDay(slot.day)
  }, [classType, startCategory, startLevel, openClass])

  // Opening one class closes another above it: hold the pressed one still under the pointer.
  useLayoutEffect(() => {
    const pin = pinned.current
    pinned.current = null
    if (!pin?.element.isConnected) return
    const moved = pin.element.getBoundingClientRect().top - pin.top
    if (moved) window.scrollBy(0, moved)
  }, [openId])

  const matching = useMemo(
    () =>
      slots.filter(
        (s) =>
          (!category || categoryOf(s) === category) && (!level || levelOf(s) === level) && (!type || s.type === type),
      ),
    [category, level, type],
  )
  const open = matching.find((s) => s.id === openId) ?? null

  const toggle = (slot: Slot, element: HTMLElement) => {
    pinned.current = { element, top: element.getBoundingClientRect().top }
    setOpenId(open?.id === slot.id ? null : slot.id)
  }

  const focusSlot = (id: string, scroll: boolean) =>
    requestAnimationFrame(() => {
      const button = [...document.querySelectorAll<HTMLElement>(`[data-slot="${id}"]`)].find((b) => b.offsetParent)
      if (scroll) button?.scrollIntoView({ block: 'start' })
      button?.focus({ preventScroll: true })
    })

  /** Another time of the same class. */
  const moveTo = (slot: Slot) => {
    if (level && levelOf(slot) !== level) setLevel(null)
    setDay(slot.day)
    setOpenId(slot.id)
    focusSlot(slot.id, true)
  }

  const close = () => {
    if (open) focusSlot(open.id, false)
    setOpenId(null)
  }

  const clear = () => {
    setCategory(null)
    setLevel(null)
    setType(null)
  }

  /** From further down the page: narrow the week, then go up to it. */
  const showInWeek = (pick: { type?: ClassTypeId; level?: Level }) => {
    setCategory(null)
    setType(pick.type ?? null)
    setLevel(pick.level ?? null)
    setOpenId(null)
    const first = slots.find(
      (s) => s.day >= today() && (!pick.type || s.type === pick.type) && (!pick.level || levelOf(s) === pick.level),
    )
    const any = slots.find((s) => (!pick.type || s.type === pick.type) && (!pick.level || levelOf(s) === pick.level))
    setDay((first ?? any)?.day ?? today())
    goTo('week')
  }

  const board = { matching, open, onToggle: toggle, onMoveTo: moveTo, onClose: close }

  return (
    <Page page="classes" onNavigate={onNavigate}>
      <Section id="classes" tone="flame" className="pt-10 pb-10 lg:pt-12 lg:pb-11">
        <SectionHeading
          as="h1"
          sectionId="classes"
          title="Pick your lane"
          intro="Seven days, seven lanes. Choose any class to see what happens in it, who coaches it and how to ask for a place."
        />
      </Section>

      <Section id="week" tone="ink" edge="flame" className="pt-7 [overflow-anchor:none] lg:pt-7">
        <h2 id="week-title" className="sr-only">
          The weekly timetable
        </h2>
        <Filters
          category={category}
          level={level}
          type={type}
          count={matching.length}
          onCategory={(next) => {
            setCategory(next)
            setType(null)
          }}
          onLevel={setLevel}
          onClearType={() => setType(null)}
          onClear={clear}
        />
        <WeekTrack {...board} />
        <DayLanes {...board} day={day} onDay={setDay} onClear={clear} />
        <p className="mt-6 text-soft">
          Demo timetable. The club still has to confirm its real classes, levels, times and coaches.
        </p>
      </Section>

      <CategoryBand category="cardio" tone="flame" edge="paper" onShow={(id) => showInWeek({ type: id })} />
      <CategoryBand category="strength" tone="paper" edge="ink" flip onShow={(id) => showInWeek({ type: id })} />
      <CategoryBand category="recovery" tone="ink" edge="flame" onShow={(id) => showInWeek({ type: id })} />
      <LevelRamp onShow={(picked) => showInWeek({ level: picked })} />
    </Page>
  )
}

export const args = {
  classType: '',
  category: '',
  level: '',
  openClass: '',
}

export const argTypes = {
  classType: { control: 'select', options: ['', 'hiit', 'cycling', 'yoga', 'strength', 'mobility', 'functional'] },
  category: { control: 'select', options: ['', 'cardio', 'strength', 'recovery'] },
  level: { control: 'select', options: ['', 'Beginner', 'Intermediate', 'Advanced'] },
  openClass: { control: 'select', options: ['', 'sat-0900-yoga', 'sun-1930-hiit', 'mon-0700-strength', 'wed-0700-cycling'] },
}
