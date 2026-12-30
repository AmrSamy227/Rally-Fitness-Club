'use client'

import React, { Suspense } from 'react'
import { useSearchParams } from 'next/navigation'

import CartAndCheckout from '@/legacy/bmbg3JiSULJotQZ5PP56Mx.screen'
import Product from '@/legacy/nNSDuifquA48oyL12zSEUh.screen'
import Shop from '@/legacy/qGau2obt1ZvZ1Z4D8L8Mhi.screen'

function ShopContent() {
  const params = useSearchParams()
  const cart = params.get('cart')
  const productId = params.get('product')
  const category = params.get('category') ?? ''

  if (cart) {
    return <CartAndCheckout />
  }
  if (productId) {
    return <Product product={productId} />
  }
  return <Shop category={category} />
}

export default function ShopPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-ink" />}>
      <ShopContent />
    </Suspense>
  )
}
