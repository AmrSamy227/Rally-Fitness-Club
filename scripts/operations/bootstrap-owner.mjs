#!/usr/bin/env node
/**
 * RALLY Fitness Club — One-Time Initial Owner Bootstrap Script
 *
 * Safely provisions the initial OWNER_SUPER_ADMIN account without exposing a public
 * HTTP bootstrap endpoint or inventing placeholder emails.
 *
 * Usage:
 *   node scripts/operations/bootstrap-owner.mjs --email owner@example.com --name "Owner Name" [--send-invite --redirect-url https://app.example.com/auth/callback?next=/auth/set-password]
 */

import path from 'node:path'
import { createRequire } from 'node:module'

const ROOT_DIR = path.resolve(import.meta.dirname, '..', '..')
const API_DIR = path.join(ROOT_DIR, 'apps', 'api')
const require = createRequire(path.join(API_DIR, 'package.json'))
const dotenv = require('dotenv')
const { createClient } = require('@supabase/supabase-js')
const { PrismaClient } = require('@prisma/client')

dotenv.config({ path: path.join(API_DIR, '.env') })

function getArg(flag) {
  const idx = process.argv.indexOf(flag)
  if (idx === -1 || idx + 1 >= process.argv.length) return null
  return process.argv[idx + 1]?.trim() || null
}

const rawEmail = getArg('--email')
const fullName = getArg('--name')
const sendInvite = process.argv.includes('--send-invite')
const redirectUrl = getArg('--redirect-url')

if (!rawEmail || !fullName) {
  console.error('Usage: node scripts/operations/bootstrap-owner.mjs --email <real-email> --name "<Full Name>" [--send-invite --redirect-url <url>]')
  process.exit(1)
}

const emailNormalized = rawEmail.toLowerCase()
const supabaseUrl = process.env.SUPABASE_URL?.trim()
const adminKey = (process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim()
const dbUrl = (process.env.DIRECT_URL || process.env.DATABASE_URL || '').trim()

if (!supabaseUrl || !adminKey || !dbUrl) {
  console.error('Missing SUPABASE_URL, SUPABASE_SECRET_KEY, or DIRECT_URL in apps/api/.env.')
  process.exit(1)
}

if (sendInvite && !redirectUrl) {
  console.error('--redirect-url is required when using --send-invite.')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, adminKey, {
  auth: { autoRefreshToken: false, persistSession: false },
})
const prisma = new PrismaClient({ datasources: { db: { url: dbUrl } } })

try {
  const { data: listed, error: listErr } = await supabase.auth.admin.listUsers({ page: 1, perPage: 200 })
  if (listErr) throw new Error(listErr.message)

  let authUser = listed?.users?.find((u) => u.email?.toLowerCase() === emailNormalized) ?? null
  let authAction = 'EXISTING_AUTH_USER'

  if (!authUser) {
    if (sendInvite) {
      const { data: invited, error: inviteErr } = await supabase.auth.admin.inviteUserByEmail(emailNormalized, {
        redirectTo: redirectUrl,
        data: { full_name: fullName, rally_owner_bootstrap: true },
      })
      if (inviteErr || !invited?.user) throw new Error(inviteErr?.message ?? 'Invite failed')
      authUser = invited.user
      authAction = 'INVITED_VIA_EMAIL'
    } else {
      const { data: created, error: createErr } = await supabase.auth.admin.createUser({
        email: emailNormalized,
        email_confirm: false,
        user_metadata: { full_name: fullName, rally_owner_bootstrap: true },
      })
      if (createErr || !created?.user) throw new Error(createErr?.message ?? 'Auth user creation failed')
      authUser = created.user
      authAction = 'CREATED_UNCONFIRMED_USE_PASSWORD_RESET_OR_INVITE'
    }
  }

  const branch = await prisma.branch.findFirstOrThrow({
    where: { isActive: true },
    orderBy: { createdAt: 'asc' },
  })
  const ownerRole = await prisma.role.findUniqueOrThrow({ where: { key: 'OWNER_SUPER_ADMIN' } })

  const staff = await prisma.$transaction(async (tx) => {
    const existing = await tx.staffProfile.findUnique({ where: { emailNormalized } })
    if (existing) {
      await tx.staffRole.upsert({
        where: { staffId_roleId: { staffId: existing.id, roleId: ownerRole.id } },
        create: { staffId: existing.id, roleId: ownerRole.id },
        update: {},
      })
      return existing
    }

    const createdStaff = await tx.staffProfile.create({
      data: {
        authUserId: authUser.id,
        emailNormalized,
        fullName,
        defaultBranchId: branch.id,
        status: 'ACTIVE',
      },
    })

    await tx.staffRole.create({
      data: {
        staffId: createdStaff.id,
        roleId: ownerRole.id,
      },
    })

    await tx.auditLog.create({
      data: {
        actorId: authUser.id,
        actorRole: 'OWNER_SUPER_ADMIN',
        action: 'staff:owner_bootstrapped',
        entityType: 'staff_profiles',
        entityId: createdStaff.id,
        branchId: branch.id,
        metadataJson: { authAction },
      },
    })

    return createdStaff
  })

  console.log(
    JSON.stringify({
      status: 'OWNER_BOOTSTRAPPED',
      staffId: staff.id,
      authAction,
      role: 'OWNER_SUPER_ADMIN',
      branchId: branch.id,
    }),
  )
} finally {
  await prisma.$disconnect()
}
