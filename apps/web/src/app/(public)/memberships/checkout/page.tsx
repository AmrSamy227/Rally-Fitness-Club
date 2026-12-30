import React, { Suspense } from 'react'

import { CheckoutClient } from './CheckoutClient'

export const metadata = {
  title: 'Membership Checkout — RALLY Fitness Club',
  description: 'Complete a demo membership or access-pass checkout.',
}

export default function MembershipCheckoutPage() {
  return (
    <Suspense fallback={<div className="py-16 text-center text-sm text-text-muted">Loading checkout...</div>}>
      <CheckoutClient />
    </Suspense>
  )
}
