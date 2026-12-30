import React from 'react'
import { redirect } from 'next/navigation'

import { createSupabaseServerClient, isSupabaseServerConfigured } from '@/lib/supabase/server'
import { TrainerClient } from './TrainerClient'

export const dynamic = 'force-dynamic'

export default async function TrainerPage() {
  if (!isSupabaseServerConfigured()) {
    redirect('/auth/login?error=config')
  }

  const supabase = await createSupabaseServerClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/auth/login?next=/trainer')
  }

  return <TrainerClient />
}
