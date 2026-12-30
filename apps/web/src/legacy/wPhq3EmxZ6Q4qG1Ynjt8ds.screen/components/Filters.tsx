'use client'

import React from 'react'
import { X } from 'lucide-react'

import { classTypes, slots, type ClassTypeId } from '../../shared/data/schedule'
import { categories, levels, rank, PAINT, type CategoryId, type Level } from './guide'
import { LevelBars } from './LevelBars'

type Props = {
  category: CategoryId | null
  level: Level | null
  type: ClassTypeId | null
  count: number
  onCategory: (category: CategoryId | null) => void
  onLevel: (level: Level | null) => void
  onClearType: () => void
  onClear: () => void
}

/** The category buttons double as the timetable's colour key. */
export function Filters({ category, level, type, count, onCategory, onLevel, onClearType, onClear }: Props) {
  const typeName = classTypes.find((t) => t.id === type)?.name
  const filtered = Boolean(category || level || type)
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-x-10 gap-y-4 px-2">
        <div role="group" aria-label="Category" className="flex flex-wrap gap-x-3 gap-y-2.5">
          <Chip on={!category} onClick={() => onCategory(null)}>
            All
          </Chip>
          {categories.map((c) => (
            <Chip key={c.id} on={category === c.id} onClick={() => onCategory(category === c.id ? null : c.id)}>
              <span
                aria-hidden="true"
                className={`slant h-3.5 w-5 ${PAINT[c.id].box} ${category === c.id && c.id === 'strength' ? 'shadow-[inset_0_0_0_2px_#171717]' : ''}`}
              />
              {c.name}
            </Chip>
          ))}
        </div>
        <div role="group" aria-label="Level" className="flex flex-wrap gap-x-3 gap-y-2.5">
          <Chip on={!level} onClick={() => onLevel(null)}>
            Any level
          </Chip>
          {levels.map((l) => (
            <Chip key={l} on={level === l} onClick={() => onLevel(level === l ? null : l)}>
              <LevelBars rank={rank(l)} />
              {l}
            </Chip>
          ))}
        </div>
      </div>

      <div className="flex min-h-11 flex-wrap items-center gap-x-6 gap-y-1">
        <p aria-live="polite">
          {filtered ? (
            <>
              <strong>{count}</strong> of {slots.length} classes{count === 0 && '. Nothing in the week matches that.'}
            </>
          ) : (
            <>
              <strong>{count}</strong> classes a week
            </>
          )}
        </p>
        {typeName && (
          <button
            type="button"
            aria-label={`Stop showing only ${typeName}`}
            onClick={onClearType}
            className="type-label inline-flex min-h-11 cursor-pointer items-center gap-2 text-mark"
          >
            Only {typeName}
            <X aria-hidden="true" size={18} strokeWidth={2.5} />
          </button>
        )}
        {filtered && (
          <button
            type="button"
            onClick={onClear}
            className="min-h-11 cursor-pointer font-semibold underline underline-offset-4 hover:decoration-2"
          >
            Show the whole week
          </button>
        )}
      </div>
    </div>
  )
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`group/chip type-label relative isolate inline-flex min-h-11 cursor-pointer items-center gap-2 px-3 text-[0.9375rem] whitespace-nowrap transition-colors duration-150 ease-run sm:px-4 ${on ? 'text-ink' : 'text-paper'}`}
    >
      <span
        aria-hidden="true"
        className={`slant absolute inset-0 -z-10 rounded-[3px] transition-colors duration-150 ease-run ${on ? 'bg-paper' : 'bg-paper/12 group-hover/chip:bg-paper/22'}`}
      />
      {children}
    </button>
  )
}
