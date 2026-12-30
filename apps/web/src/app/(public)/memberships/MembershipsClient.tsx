'use client'

import React, { useEffect, useState } from 'react'
import type { MembershipPlanDto } from '@rally/shared'

import Memberships from '@/legacy/kMoHY6fUuGYUwT5U6qZURy.screen'
import { fetchPublicPlans } from '@/lib/api/memberships'

export function MembershipsClient() {
  const [livePlans, setLivePlans] = useState<MembershipPlanDto[] | null>(null)
  const [source, setSource] = useState<'api' | 'fallback'>('fallback')

  useEffect(() => {
    let active = true
    fetchPublicPlans()
      .then((plans) => {
        if (active && plans && plans.length > 0) {
          setLivePlans(plans)
          setSource('api')
        }
      })
      .catch(() => undefined)
    return () => {
      active = false
    }
  }, [])

  return <Memberships livePlans={livePlans} priceSource={source} />
}
