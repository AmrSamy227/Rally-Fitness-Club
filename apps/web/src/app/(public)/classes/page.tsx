'use client'

import React, { Suspense } from 'react'
import { useSearchParams } from 'next/navigation'

import Classes from '@/legacy/wPhq3EmxZ6Q4qG1Ynjt8ds.screen'

function ClassesContent() {
  const params = useSearchParams()
  return (
    <Classes
      classType={params.get('type') ?? ''}
      category={params.get('category') ?? ''}
      level={params.get('level') ?? ''}
      openClass={params.get('slot') ?? ''}
    />
  )
}

export default function ClassesPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-ink" />}>
      <ClassesContent />
    </Suspense>
  )
}
