import React from 'react'
import { redirect } from 'next/navigation'

import { createSupabaseServerClient, isSupabaseServerConfigured } from '@/lib/supabase/server'
import { ReceptionClient } from './ReceptionClient'

export const dynamic = 'force-dynamic'

export default async function ReceptionPage() {
  if (!isSupabaseServerConfigured()) {
    redirect('/auth/login?error=config')
  }

  const supabase = await createSupabaseServerClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/auth/login?next=/reception')
  }

  return <ReceptionClient />
}
