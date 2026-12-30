import React from 'react'
import { redirect } from 'next/navigation'

import { createSupabaseServerClient, isSupabaseServerConfigured } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  if (!isSupabaseServerConfigured()) {
    redirect('/auth/login?error=config')
  }

  const supabase = await createSupabaseServerClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/auth/login?next=/admin')
  }

  return <>{children}</>
}
