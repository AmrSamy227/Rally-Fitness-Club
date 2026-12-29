'use client'

import dynamic from 'next/dynamic'
import React from 'react'

import { Skeleton } from '../ui/Feedback'

const LeafletMap = dynamic(
  () => import('./RallyInteractiveMapClient').then((mod) => mod.RallyInteractiveMapClient),
  {
    ssr: false,
    loading: () => <Skeleton className="h-[320px] w-full rounded-none bg-graphite-muted sm:h-[380px]" />,
  },
)

type Props = {
  selectedSlug: string
  onSelect: (slug: string) => void
  className?: string
}

export function RallyInteractiveMap(props: Props) {
  return <LeafletMap {...props} />
}
