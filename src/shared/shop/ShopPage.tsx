import React from 'react'

import { Footer } from '../site/Footer'
import type { Navigate } from '../site/go'
import { Header } from '../site/Header'
import { Site } from '../site/Site'
import { Added } from './Added'
import { CartDrawer } from './cart/CartDrawer'
import { MobileShopDock } from './MobileShopDock'
import { ShopBar } from './ShopBar'
import type { CategoryId } from './types'

type Props = {
  /** Marked in the shop bar. */
  category?: CategoryId
  /** True on the cart page, where the bag is already on show, so no drawer opens over it. */
  onCart?: boolean
  onNavigate?: Navigate
  /** Sections, ending on an ink one, or one with edge="ink", so the page runs into the footer. */
  children: React.ReactNode
}

/** Every shop page: the site header, the shop bar, the content and the footer. */
export function ShopPage({ category, onCart, onNavigate, children }: Props) {
  return (
    <Site onNavigate={onNavigate}>
      <Header page="shop" />
      <div className="pt-16 lg:pt-[72px]">
        <ShopBar category={category} onCart={onCart} />
        <main tabIndex={-1} className="pb-20 outline-none lg:pb-0 [&_section]:scroll-mt-[80px] lg:[&_section]:scroll-mt-[128px]">
          {children}
        </main>
      </div>
      <Footer page="shop" />
      <MobileShopDock category={category} onCart={onCart} />
      <Added />
      {!onCart && <CartDrawer />}
    </Site>
  )
}
