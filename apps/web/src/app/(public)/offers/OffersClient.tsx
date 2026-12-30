'use client'

import React, { useEffect, useState } from 'react'
import type { PromotionDto } from '@rally/shared'

import OffersAndDeals from '@/legacy/kaLTyMYZi3oQhz7kPEZVnx.screen'
import { fetchActivePromotions } from '@/lib/api/memberships'

export function OffersClient() {
  const [livePromos, setLivePromos] = useState<PromotionDto[] | null>(null)

  useEffect(() => {
    let active = true
    fetchActivePromotions()
      .then((promos) => {
        if (active && promos && promos.length > 0) {
          setLivePromos(promos)
        }
      })
      .catch(() => undefined)
    return () => {
      active = false
    }
  }, [])

  return <OffersAndDeals livePromos={livePromos} />
}
