import React, { useState } from 'react'
import { Check, Minus } from 'lucide-react'

import { branches, type BranchId } from '../../shared/data/locations'
import { Button } from '../../shared/kit/Button'
import { useJoin } from '../../shared/kit/join'
import { Section } from '../../shared/kit/Section'
import { SectionHeading } from '../../shared/kit/SectionHeading'
import { useGo } from '../../shared/site/go'
import { links } from '../../shared/site/links'

/** Side-by-side comparison of any two RALLY branches. */
export function BranchCompare() {
  const [leftId, setLeftId] = useState<BranchId>('zahraa-el-maadi')
  const [rightId, setRightId] = useState<BranchId>('fifth-settlement')
  const { setInterest } = useJoin()
  const go = useGo()

  const left = branches.find((b) => b.id === leftId) ?? branches[0]
  const right = branches.find((b) => b.id === rightId) ?? branches[1]

  const rows: { label: string; a: string | boolean; b: string | boolean }[] = [
    { label: 'District / City', a: left.city, b: right.city },
    { label: 'Opening hours', a: left.hours, b: right.hours },
    { label: 'Training zones', a: `${left.facilities.length} zones`, b: `${right.facilities.length} zones` },
    { label: 'Group class formats', a: `${left.classes.length} formats`, b: `${right.classes.length} formats` },
    { label: 'Sauna & Jacuzzi', a: left.amenities.saunaJacuzzi, b: right.amenities.saunaJacuzzi },
    { label: 'Member Lounge & Healthy Bar', a: left.amenities.memberLounge, b: right.amenities.memberLounge },
    { label: 'InBody Assessment', a: left.amenities.inBody, b: right.amenities.inBody },
    { label: 'Personal Lockers', a: left.amenities.personalLockers, b: right.amenities.personalLockers },
    { label: 'Daily Towel Service', a: left.amenities.towelService, b: right.amenities.towelService },
  ]

  return (
    <Section id="compare-branches" tone="ink" edge="ink">
      <SectionHeading
        sectionId="compare-branches"
        title={
          <>
            Compare two <span className="type-outline">clubs</span>
          </>
        }
        intro="Services and recovery suites can vary by branch. Pick any two locations to compare side by side."
      />

      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:mt-12">
        <label className="grid gap-2">
          <span className="type-label text-sm uppercase text-soft">First branch</span>
          <select
            value={leftId}
            onChange={(e) => setLeftId(e.target.value as BranchId)}
            className="min-h-12 rounded-[3px] border-2 border-fg bg-ink px-4 font-semibold text-fg"
          >
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name} ({b.city})
              </option>
            ))}
          </select>
        </label>

        <label className="grid gap-2">
          <span className="type-label text-sm uppercase text-soft">Second branch</span>
          <select
            value={rightId}
            onChange={(e) => setRightId(e.target.value as BranchId)}
            className="min-h-12 rounded-[3px] border-2 border-fg bg-ink px-4 font-semibold text-fg"
          >
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name} ({b.city})
              </option>
            ))}
          </select>
        </label>
      </div>

      <div role="table" aria-label="Branch comparison" className="mt-8 border-t-2 border-fg">
        <div role="row" className="grid grid-cols-[1.2fr_1fr_1fr] border-b border-line py-4">
          <span role="columnheader" className="type-label text-sm uppercase text-soft">
            Feature
          </span>
          <span role="columnheader" className="type-display text-lg sm:text-xl">
            {left.name}
          </span>
          <span role="columnheader" className="type-display text-lg sm:text-xl">
            {right.name}
          </span>
        </div>

        {rows.map((row) => (
          <div key={row.label} role="row" className="grid grid-cols-[1.2fr_1fr_1fr] items-center gap-3 border-b border-line py-4">
            <span role="rowheader" className="font-semibold">
              {row.label}
            </span>
            <CellValue value={row.a} />
            <CellValue value={row.b} />
          </div>
        ))}

        <div role="row" className="grid grid-cols-[1.2fr_1fr_1fr] items-center gap-3 pt-6">
          <span role="rowheader" className="type-label text-sm uppercase text-soft">
            Select home club
          </span>
          <div>
            <Button
              variant="flame"
              onClick={() => {
                setInterest({ branch: left.id })
                go(links.memberships)
              }}
              className="min-h-11"
            >
              Choose {left.name}
            </Button>
          </div>
          <div>
            <Button
              variant="line"
              onClick={() => {
                setInterest({ branch: right.id })
                go(links.memberships)
              }}
              className="min-h-11"
            >
              Choose {right.name}
            </Button>
          </div>
        </div>
      </div>
    </Section>
  )
}

function CellValue({ value }: { value: string | boolean }) {
  if (typeof value === 'string') return <span role="cell" className="text-sm text-soft sm:text-base">{value}</span>
  return (
    <span role="cell" className="inline-flex items-center gap-1.5 text-sm font-semibold">
      {value ? (
        <>
          <Check aria-hidden="true" size={18} className="text-flame" />
          <span>Included</span>
        </>
      ) : (
        <>
          <Minus aria-hidden="true" size={18} className="text-soft" />
          <span className="text-soft">Not at this club</span>
        </>
      )}
    </span>
  )
}
