import React from 'react'
import { redirect } from 'next/navigation'

import { createSupabaseServerClient, isSupabaseServerConfigured } from '@/lib/supabase/server'
import { PortalClient } from './PortalClient'

export const dynamic = 'force-dynamic'

export default async function PortalPage() {
  if (!isSupabaseServerConfigured()) {
    redirect('/auth/login?error=config')
  }

  const supabase = await createSupabaseServerClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/auth/login?next=/portal')
  }

  return (
    <PortalClient
      authUserId={user.id}
      email={user.email ?? ''}
      emailVerified={Boolean(user.email_confirmed_at)}
    />
  )
}
