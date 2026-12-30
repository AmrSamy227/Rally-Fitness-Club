'use client'

import React from 'react'
import { UserRound } from 'lucide-react'

import { Wordmark } from '../../shared/kit/Wordmark'

type Props = { name: string; plan: string; branch: string }

/** A sample of the card a member would carry. Sized in container units, so it is one drawing at any width. */
export function MemberCard({ name, plan, branch }: Props) {
  return (
    <figure className="@container w-full max-w-[36rem]">
      <div className="tone-flame relative isolate aspect-[1.586] overflow-hidden rounded-[3.5cqw] bg-ground p-[6cqw]">
        <Wordmark outline className="absolute -right-[12cqw] bottom-[13cqw] -z-10 h-[29cqw] w-auto opacity-20" />
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 -z-10 h-[15cqw] bg-ink" />

        <div className="flex h-full flex-col justify-between">
          <div className="flex items-start justify-between gap-[4cqw]">
            <div>
              <Wordmark className="h-[6.5cqw] w-auto" />
              <p className="type-label mt-[2cqw] text-[3.4cqw] leading-none">Membership card</p>
            </div>
            <div className="flex h-[23cqw] w-[19cqw] items-end justify-center overflow-hidden rounded-[1cqw] bg-paper">
              <UserRound aria-hidden="true" strokeWidth={1.25} className="size-[18cqw]" />
              <span className="sr-only">Member photo</span>
            </div>
          </div>

          <div className="mb-[11cqw]">
            <p dir="auto" className="type-display truncate py-[0.5cqw] text-[7.4cqw] leading-tight">
              {name || 'Your name'}
            </p>
            <p className="text-[3.6cqw] font-semibold tabular-nums">Member no. 0000 0000</p>
          </div>
        </div>

        <div className="absolute inset-x-[6cqw] bottom-0 flex h-[15cqw] items-center justify-between gap-[4cqw] text-paper">
          <span className="type-label text-[5cqw]">{plan}</span>
          <span className="truncate text-[3.6cqw]">{branch}</span>
        </div>
      </div>
      <figcaption className="mt-4 text-soft">Sample card. The number is not a real membership.</figcaption>
    </figure>
  )
}
