'use client'

import React from 'react'
import { useParams } from 'next/navigation'

import TrainerProfile from '@/legacy/niEXpgVH3kjWj5khoCL2Qi.screen'

export default function TrainerDetailPage() {
  const params = useParams<{ slug: string }>()
  const slug = typeof params?.slug === 'string' ? params.slug : 'omar'
  return <TrainerProfile coach={slug} />
}
