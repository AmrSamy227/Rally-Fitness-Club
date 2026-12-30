'use client'

import React from 'react'

import { ShopPage } from '../shared/shop/ShopPage'
import { BestSellers } from './components/BestSellers'
import { Campaign } from './components/Campaign'
import { Catalogue } from './components/Catalogue'
import { CategoryLanes } from './components/CategoryLanes'
import { Collections } from './components/Collections'
import { Drops } from './components/Drops'
import { Help } from './components/Help'
import { Listing } from './components/Listing'
import { MemberLane } from './components/MemberLane'
import { NewArrivals } from './components/NewArrivals'
import { Newsletter } from './components/Newsletter'
import { Nutrition } from './components/Nutrition'
import { scopeOf } from './scope'

type Props = Partial<typeof args> & { onNavigate?: (href: string) => void }

/** The store front. With a category, a collection or the wishlist open, it is that list instead. */
export default function Shop(props: Props) {
  const { category, onNavigate } = { ...args, ...props }
  const scope = scopeOf(category)

  return (
    <ShopPage category={scope?.category} onNavigate={onNavigate}>
      {scope ? (
        <Listing key={category} scope={scope} />
      ) : (
        <>
          <Campaign />
          <NewArrivals />
          <Nutrition />
          <Collections />
          <BestSellers />
          <CategoryLanes />
          <Drops />
          <Catalogue id="all" title="The whole kit" edge="ink" />
          <MemberLane />
        </>
      )}
      <Help />
      <Newsletter />
    </ShopPage>
  )
}

export const args = {
  category: '',
}

export const argTypes = {
  category: {
    control: 'select',
    options: [
      '',
      'apparel',
      'bags',
      'equipment',
      'lifestyle',
      'limited',
      'collection-essentials',
      'collection-performance',
      'collection-women',
      'collection-accessories',
      'collection-lifestyle',
      'wishlist',
    ],
  },
}
