'use client'

import React from 'react'

import type { Navigate } from '../site/go'
import { Added } from './Added'
import { CartDrawer } from './cart/CartDrawer'
import { MobileShopDock } from './MobileShopDock'
import { ShopBar } from './ShopBar'
import type { CategoryId } from './types'

type Props = {
  category?: CategoryId
  onCart?: boolean
  onNavigate?: Navigate
  children: React.ReactNode
}

export function ShopPage({ category, onCart, children }: Props) {
  return (
    <>
      <div className="pt-16 lg:pt-[72px]">
        <ShopBar category={category} onCart={onCart} />
        <div className="pb-20 outline-none lg:pb-0 [&_section]:scroll-mt-[80px] lg:[&_section]:scroll-mt-[128px]">
          {children}
        </div>
      </div>
      <MobileShopDock category={category} onCart={onCart} />
      <Added />
      {!onCart && <CartDrawer />}
    </>
  )
}
