import { PrismaClient } from '@prisma/client'
import pg from 'pg'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { runSeed } from '../prisma/seed'

const runtimeUrl = process.env.DATABASE_URL
const ownerUrl = process.env.DIRECT_URL
const describeDb = runtimeUrl && ownerUrl ? describe : describe.skip

const ALL_APP_TABLES = [
  'access_credentials',
  'access_logs',
  'access_points',
  'addon_catalog',
  'attendance_records',
  'audit_logs',
  'benefits',
  'branches',
  'crm_activities',
  'idempotency_keys',
  'leads',
  'marketing_locations',
  'member_addons',
  'member_profiles',
  'member_pt_packages',
  'membership_plan_terms',
  'membership_plans',
  'payment_attempts',
  'payment_transactions',
  'permissions',
  'plan_entitlements',
  'promotions',
  'pt_plans',
  'pt_session_ledger',
  'pt_sessions',
  'refunds',
  'role_permissions',
  'roles',
  'site_settings',
  'staff_permission_overrides',
  'staff_profiles',
  'staff_roles',
  'subscription_history',
  'subscriptions',
  'trainer_assignments',
  'trainer_availability',
  'trainer_availability_exceptions',
  'trainer_profiles',
  'visit_balances',
  'visit_ledger',
  'webhook_events',
]

const EXPECTED_POLICIES = [
  { tablename: 'access_credentials', policyname: 'rally_api_access_credentials_insert', cmd: 'INSERT', roles: ['rally_api_role'] },
  { tablename: 'access_credentials', policyname: 'rally_api_access_credentials_select', cmd: 'SELECT', roles: ['rally_api_role'] },
  { tablename: 'access_credentials', policyname: 'rally_api_access_credentials_update', cmd: 'UPDATE', roles: ['rally_api_role'] },
  { tablename: 'access_logs', policyname: 'rally_api_access_logs_insert', cmd: 'INSERT', roles: ['rally_api_role'] },
  { tablename: 'access_logs', policyname: 'rally_api_access_logs_select', cmd: 'SELECT', roles: ['rally_api_role'] },
  { tablename: 'access_points', policyname: 'rally_api_access_points_insert', cmd: 'INSERT', roles: ['rally_api_role'] },
  { tablename: 'access_points', policyname: 'rally_api_access_points_select', cmd: 'SELECT', roles: ['rally_api_role'] },
  { tablename: 'access_points', policyname: 'rally_api_access_points_update', cmd: 'UPDATE', roles: ['rally_api_role'] },
  { tablename: 'addon_catalog', policyname: 'rally_api_addon_catalog_insert', cmd: 'INSERT', roles: ['rally_api_role'] },
  { tablename: 'addon_catalog', policyname: 'rally_api_addon_catalog_select', cmd: 'SELECT', roles: ['rally_api_role'] },
  { tablename: 'addon_catalog', policyname: 'rally_api_addon_catalog_update', cmd: 'UPDATE', roles: ['rally_api_role'] },
  { tablename: 'attendance_records', policyname: 'rally_api_attendance_records_insert', cmd: 'INSERT', roles: ['rally_api_role'] },
  { tablename: 'attendance_records', policyname: 'rally_api_attendance_records_select', cmd: 'SELECT', roles: ['rally_api_role'] },
  { tablename: 'attendance_records', policyname: 'rally_api_attendance_records_update', cmd: 'UPDATE', roles: ['rally_api_role'] },
  { tablename: 'audit_logs', policyname: 'rally_api_audit_logs_insert', cmd: 'INSERT', roles: ['rally_api_role'] },
  { tablename: 'audit_logs', policyname: 'rally_api_audit_logs_select', cmd: 'SELECT', roles: ['rally_api_role'] },
  { tablename: 'benefits', policyname: 'rally_api_benefits_insert', cmd: 'INSERT', roles: ['rally_api_role'] },
  { tablename: 'benefits', policyname: 'rally_api_benefits_select', cmd: 'SELECT', roles: ['rally_api_role'] },
  { tablename: 'benefits', policyname: 'rally_api_benefits_update', cmd: 'UPDATE', roles: ['rally_api_role'] },
  { tablename: 'branches', policyname: 'rally_api_branches_select', cmd: 'SELECT', roles: ['rally_api_role'] },
  { tablename: 'branches', policyname: 'rally_api_branches_update', cmd: 'UPDATE', roles: ['rally_api_role'] },
  { tablename: 'crm_activities', policyname: 'rally_api_crm_activities_insert', cmd: 'INSERT', roles: ['rally_api_role'] },
  { tablename: 'crm_activities', policyname: 'rally_api_crm_activities_select', cmd: 'SELECT', roles: ['rally_api_role'] },
  { tablename: 'crm_activities', policyname: 'rally_api_crm_activities_update', cmd: 'UPDATE', roles: ['rally_api_role'] },
  { tablename: 'idempotency_keys', policyname: 'rally_api_idempotency_keys_all', cmd: 'ALL', roles: ['rally_api_role'] },
  { tablename: 'leads', policyname: 'rally_api_leads_insert', cmd: 'INSERT', roles: ['rally_api_role'] },
  { tablename: 'leads', policyname: 'rally_api_leads_select', cmd: 'SELECT', roles: ['rally_api_role'] },
  { tablename: 'leads', policyname: 'rally_api_leads_update', cmd: 'UPDATE', roles: ['rally_api_role'] },
  { tablename: 'marketing_locations', policyname: 'rally_api_marketing_locations_select', cmd: 'SELECT', roles: ['rally_api_role'] },
  { tablename: 'member_addons', policyname: 'rally_api_member_addons_insert', cmd: 'INSERT', roles: ['rally_api_role'] },
  { tablename: 'member_addons', policyname: 'rally_api_member_addons_select', cmd: 'SELECT', roles: ['rally_api_role'] },
  { tablename: 'member_addons', policyname: 'rally_api_member_addons_update', cmd: 'UPDATE', roles: ['rally_api_role'] },
  { tablename: 'member_profiles', policyname: 'rally_api_member_profiles_insert', cmd: 'INSERT', roles: ['rally_api_role'] },
  { tablename: 'member_profiles', policyname: 'rally_api_member_profiles_select', cmd: 'SELECT', roles: ['rally_api_role'] },
  { tablename: 'member_profiles', policyname: 'rally_api_member_profiles_update', cmd: 'UPDATE', roles: ['rally_api_role'] },
  { tablename: 'member_pt_packages', policyname: 'rally_api_member_pt_packages_insert', cmd: 'INSERT', roles: ['rally_api_role'] },
  { tablename: 'member_pt_packages', policyname: 'rally_api_member_pt_packages_select', cmd: 'SELECT', roles: ['rally_api_role'] },
  { tablename: 'member_pt_packages', policyname: 'rally_api_member_pt_packages_update', cmd: 'UPDATE', roles: ['rally_api_role'] },
  { tablename: 'membership_plan_terms', policyname: 'rally_api_membership_plan_terms_insert', cmd: 'INSERT', roles: ['rally_api_role'] },
  { tablename: 'membership_plan_terms', policyname: 'rally_api_membership_plan_terms_select', cmd: 'SELECT', roles: ['rally_api_role'] },
  { tablename: 'membership_plan_terms', policyname: 'rally_api_membership_plan_terms_update', cmd: 'UPDATE', roles: ['rally_api_role'] },
  { tablename: 'membership_plans', policyname: 'rally_api_membership_plans_insert', cmd: 'INSERT', roles: ['rally_api_role'] },
  { tablename: 'membership_plans', policyname: 'rally_api_membership_plans_select', cmd: 'SELECT', roles: ['rally_api_role'] },
  { tablename: 'membership_plans', policyname: 'rally_api_membership_plans_update', cmd: 'UPDATE', roles: ['rally_api_role'] },
  { tablename: 'payment_attempts', policyname: 'rally_api_payment_attempts_insert', cmd: 'INSERT', roles: ['rally_api_role'] },
  { tablename: 'payment_attempts', policyname: 'rally_api_payment_attempts_select', cmd: 'SELECT', roles: ['rally_api_role'] },
  { tablename: 'payment_attempts', policyname: 'rally_api_payment_attempts_update', cmd: 'UPDATE', roles: ['rally_api_role'] },
  { tablename: 'payment_transactions', policyname: 'rally_api_payment_transactions_insert', cmd: 'INSERT', roles: ['rally_api_role'] },
  { tablename: 'payment_transactions', policyname: 'rally_api_payment_transactions_select', cmd: 'SELECT', roles: ['rally_api_role'] },
  { tablename: 'payment_transactions', policyname: 'rally_api_payment_transactions_update', cmd: 'UPDATE', roles: ['rally_api_role'] },
  { tablename: 'permissions', policyname: 'rally_api_permissions_select', cmd: 'SELECT', roles: ['rally_api_role'] },
  { tablename: 'plan_entitlements', policyname: 'rally_api_plan_entitlements_all', cmd: 'ALL', roles: ['rally_api_role'] },
  { tablename: 'promotions', policyname: 'rally_api_promotions_insert', cmd: 'INSERT', roles: ['rally_api_role'] },
  { tablename: 'promotions', policyname: 'rally_api_promotions_select', cmd: 'SELECT', roles: ['rally_api_role'] },
  { tablename: 'promotions', policyname: 'rally_api_promotions_update', cmd: 'UPDATE', roles: ['rally_api_role'] },
  { tablename: 'pt_plans', policyname: 'rally_api_pt_plans_insert', cmd: 'INSERT', roles: ['rally_api_role'] },
  { tablename: 'pt_plans', policyname: 'rally_api_pt_plans_select', cmd: 'SELECT', roles: ['rally_api_role'] },
  { tablename: 'pt_plans', policyname: 'rally_api_pt_plans_update', cmd: 'UPDATE', roles: ['rally_api_role'] },
  { tablename: 'pt_session_ledger', policyname: 'rally_api_pt_session_ledger_insert', cmd: 'INSERT', roles: ['rally_api_role'] },
  { tablename: 'pt_session_ledger', policyname: 'rally_api_pt_session_ledger_select', cmd: 'SELECT', roles: ['rally_api_role'] },
  { tablename: 'pt_sessions', policyname: 'rally_api_pt_sessions_insert', cmd: 'INSERT', roles: ['rally_api_role'] },
  { tablename: 'pt_sessions', policyname: 'rally_api_pt_sessions_select', cmd: 'SELECT', roles: ['rally_api_role'] },
  { tablename: 'pt_sessions', policyname: 'rally_api_pt_sessions_update', cmd: 'UPDATE', roles: ['rally_api_role'] },
  { tablename: 'refunds', policyname: 'rally_api_refunds_insert', cmd: 'INSERT', roles: ['rally_api_role'] },
  { tablename: 'refunds', policyname: 'rally_api_refunds_select', cmd: 'SELECT', roles: ['rally_api_role'] },
  { tablename: 'refunds', policyname: 'rally_api_refunds_update', cmd: 'UPDATE', roles: ['rally_api_role'] },
  { tablename: 'role_permissions', policyname: 'rally_api_role_permissions_select', cmd: 'SELECT', roles: ['rally_api_role'] },
  { tablename: 'roles', policyname: 'rally_api_roles_select', cmd: 'SELECT', roles: ['rally_api_role'] },
  { tablename: 'site_settings', policyname: 'rally_api_site_settings_select', cmd: 'SELECT', roles: ['rally_api_role'] },
  { tablename: 'site_settings', policyname: 'rally_api_site_settings_update', cmd: 'UPDATE', roles: ['rally_api_role'] },
  { tablename: 'staff_permission_overrides', policyname: 'rally_api_staff_permission_overrides_all', cmd: 'ALL', roles: ['rally_api_role'] },
  { tablename: 'staff_profiles', policyname: 'rally_api_staff_profiles_insert', cmd: 'INSERT', roles: ['rally_api_role'] },
  { tablename: 'staff_profiles', policyname: 'rally_api_staff_profiles_select', cmd: 'SELECT', roles: ['rally_api_role'] },
  { tablename: 'staff_profiles', policyname: 'rally_api_staff_profiles_update', cmd: 'UPDATE', roles: ['rally_api_role'] },
  { tablename: 'staff_roles', policyname: 'rally_api_staff_roles_delete', cmd: 'DELETE', roles: ['rally_api_role'] },
  { tablename: 'staff_roles', policyname: 'rally_api_staff_roles_insert', cmd: 'INSERT', roles: ['rally_api_role'] },
  { tablename: 'staff_roles', policyname: 'rally_api_staff_roles_select', cmd: 'SELECT', roles: ['rally_api_role'] },
  { tablename: 'subscription_history', policyname: 'rally_api_subscription_history_insert', cmd: 'INSERT', roles: ['rally_api_role'] },
  { tablename: 'subscription_history', policyname: 'rally_api_subscription_history_select', cmd: 'SELECT', roles: ['rally_api_role'] },
  { tablename: 'subscriptions', policyname: 'rally_api_subscriptions_insert', cmd: 'INSERT', roles: ['rally_api_role'] },
  { tablename: 'subscriptions', policyname: 'rally_api_subscriptions_select', cmd: 'SELECT', roles: ['rally_api_role'] },
  { tablename: 'subscriptions', policyname: 'rally_api_subscriptions_update', cmd: 'UPDATE', roles: ['rally_api_role'] },
  { tablename: 'trainer_assignments', policyname: 'rally_api_trainer_assignments_insert', cmd: 'INSERT', roles: ['rally_api_role'] },
  { tablename: 'trainer_assignments', policyname: 'rally_api_trainer_assignments_select', cmd: 'SELECT', roles: ['rally_api_role'] },
  { tablename: 'trainer_assignments', policyname: 'rally_api_trainer_assignments_update', cmd: 'UPDATE', roles: ['rally_api_role'] },
  { tablename: 'trainer_availability', policyname: 'rally_api_trainer_availability_all', cmd: 'ALL', roles: ['rally_api_role'] },
  { tablename: 'trainer_availability_exceptions', policyname: 'rally_api_trainer_exceptions_all', cmd: 'ALL', roles: ['rally_api_role'] },
  { tablename: 'trainer_profiles', policyname: 'rally_api_trainer_profiles_insert', cmd: 'INSERT', roles: ['rally_api_role'] },
  { tablename: 'trainer_profiles', policyname: 'rally_api_trainer_profiles_select', cmd: 'SELECT', roles: ['rally_api_role'] },
  { tablename: 'trainer_profiles', policyname: 'rally_api_trainer_profiles_update', cmd: 'UPDATE', roles: ['rally_api_role'] },
  { tablename: 'visit_balances', policyname: 'rally_api_visit_balances_insert', cmd: 'INSERT', roles: ['rally_api_role'] },
  { tablename: 'visit_balances', policyname: 'rally_api_visit_balances_select', cmd: 'SELECT', roles: ['rally_api_role'] },
  { tablename: 'visit_balances', policyname: 'rally_api_visit_balances_update', cmd: 'UPDATE', roles: ['rally_api_role'] },
  { tablename: 'visit_ledger', policyname: 'rally_api_visit_ledger_insert', cmd: 'INSERT', roles: ['rally_api_role'] },
  { tablename: 'visit_ledger', policyname: 'rally_api_visit_ledger_select', cmd: 'SELECT', roles: ['rally_api_role'] },
  { tablename: 'webhook_events', policyname: 'rally_api_webhook_events_insert', cmd: 'INSERT', roles: ['rally_api_role'] },
  { tablename: 'webhook_events', policyname: 'rally_api_webhook_events_select', cmd: 'SELECT', roles: ['rally_api_role'] },
  { tablename: 'webhook_events', policyname: 'rally_api_webhook_events_update', cmd: 'UPDATE', roles: ['rally_api_role'] },
]

describeDb('Database foundation, seed idempotency, least-privilege role & RLS (41 tables / 100 policies)', () => {
  const ownerPrisma = new PrismaClient({ datasources: { db: { url: ownerUrl } } })
  const runtimePrisma = new PrismaClient({ datasources: { db: { url: runtimeUrl } } })
  const ownerPool = new pg.Pool({ connectionString: ownerUrl })
  const runtimePool = new pg.Pool({ connectionString: runtimeUrl })

  beforeAll(async () => {
    await runSeed(ownerPrisma)
  })

  afterAll(async () => {
    await ownerPrisma.$disconnect()
    await runtimePrisma.$disconnect()
    await ownerPool.end()
    await runtimePool.end()
  })

  it('seed is idempotent and never overwrites admin-edited site_settings', async () => {
    const first = await runSeed(ownerPrisma)

    await ownerPrisma.siteSetting.update({
      where: { key: 'pt_cancel_cutoff_hours' },
      data: { valueJson: 24, updatedByActorId: 'admin-test' },
    })

    const second = await runSeed(ownerPrisma)
    expect(second).toEqual(first)
    expect(second.branches).toBe(1)
    expect(second.marketingLocations).toBe(5)
    expect(second.roles).toBe(10)
    expect(second.permissions).toBe(34)
    expect(second.rolePermissions).toBe(148)
    expect(second.siteSettings).toBe(10)
    expect(second.accessPoints).toBe(2)
    expect(second.trainers).toBe(5)
    expect(second.ptPlans).toBe(4)
    expect(second.benefits).toBe(19)
    expect(second.planEntitlements).toBe(57)
    expect(second.addons).toBe(4)
    expect(second.promotions).toBe(10)

    const preserved = await ownerPrisma.siteSetting.findUniqueOrThrow({
      where: { key: 'pt_cancel_cutoff_hours' },
    })
    expect(preserved.valueJson).toBe(24)

    await ownerPrisma.siteSetting.update({
      where: { key: 'pt_cancel_cutoff_hours' },
      data: { valueJson: 12, updatedByActorId: 'system-seed' },
    })

    // Seed must NEVER overwrite admin-edited membership plan prices
    const pacePlan = await ownerPrisma.membershipPlan.findUniqueOrThrow({
      where: { code: 'pace' },
      include: { terms: { where: { termCode: '1m' } } },
    })
    const paceTermId = pacePlan.terms[0]!.id
    await ownerPrisma.membershipPlanTerm.update({
      where: { id: paceTermId },
      data: { priceEgp: '1111.00' },
    })
    await runSeed(ownerPrisma)
    const afterReseed = await ownerPrisma.membershipPlanTerm.findUniqueOrThrow({
      where: { id: paceTermId },
    })
    expect(afterReseed.priceEgp?.toString()).toBe('1111')
    await ownerPrisma.membershipPlanTerm.update({
      where: { id: paceTermId },
      data: { priceEgp: '900.00' },
    })
  })

  it('enforces foreign keys and unique constraints on marketing_locations', async () => {
    await expect(
      ownerPrisma.marketingLocation.create({
        data: {
          slug: 'bad-fk-location',
          name: 'Bad FK',
          city: 'Cairo',
          region: 'Cairo',
          displayAddress: 'Nowhere',
          lat: '30.000000',
          lng: '31.000000',
          locationStatus: 'PROPOSED',
          operationalBranchId: '00000000-0000-0000-0000-000000000999',
          hoursLabel: 'TBD',
        },
      }),
    ).rejects.toThrow()
  })

  it('enforces append-only triggers (with search_path="") on audit_logs, subscription_history, and visit_ledger', async () => {
    const entry = await runtimePrisma.auditLog.create({
      data: {
        actorId: 'test-actor',
        actorRole: 'SYSTEM',
        action: 'phase04:verify_append_only',
        entityType: 'site_settings',
        entityId: 'timezone',
        metadataJson: { ok: true },
      },
    })

    await expect(
      ownerPool.query(`UPDATE public.audit_logs SET reason = 'tampered' WHERE id = $1`, [entry.id]),
    ).rejects.toThrow(/append-only/)
    await expect(
      ownerPool.query(`DELETE FROM public.audit_logs WHERE id = $1`, [entry.id]),
    ).rejects.toThrow(/append-only/)

    const { rows: fnRows } = await ownerPool.query<{ proname: string; proconfig: string[] | null; prosecdef: boolean }>(
      `SELECT p.proname, p.proconfig, p.prosecdef
       FROM pg_proc p
       JOIN pg_namespace n ON n.oid = p.pronamespace
       WHERE n.nspname = 'public'
         AND p.proname IN (
           'prevent_audit_log_mutation',
           'prevent_subscription_history_mutation',
           'prevent_visit_ledger_mutation'
         )
       ORDER BY p.proname`,
    )
    expect(fnRows).toHaveLength(3)
    for (const fn of fnRows) {
      expect(fn.prosecdef).toBe(false)
      expect(fn.proconfig ?? []).toContain('search_path=""')
    }
  })

  it('enforces least-privilege per-table CRUD grants on rally_api_user (no hard DELETE on financial/ledger/subscription tables)', async () => {
    const who = await runtimePool.query<{ current_user: string }>('SELECT current_user')
    expect(who.rows[0]?.current_user).toBe('rally_api_user')

    for (const table of ALL_APP_TABLES) {
      const res = await runtimePool.query(`SELECT count(*)::int AS cnt FROM public.${table}`)
      expect(res.rows[0]?.cnt).toBeGreaterThanOrEqual(0)
    }

    const noDeleteTables = [
      'member_profiles',
      'staff_profiles',
      'subscriptions',
      'member_addons',
      'subscription_history',
      'visit_balances',
      'visit_ledger',
      'payment_transactions',
      'payment_attempts',
      'webhook_events',
      'refunds',
      'audit_logs',
      'branches',
    ]
    for (const table of noDeleteTables) {
      await expect(runtimePool.query(`DELETE FROM public.${table}`)).rejects.toThrow(/permission denied/i)
    }

    await expect(
      runtimePool.query(`CREATE TABLE public.should_fail_ddl (id int)`),
    ).rejects.toThrow(/permission denied/i)
    await expect(
      runtimePool.query(`UPDATE public.subscription_history SET reason = 'bad'`),
    ).rejects.toThrow(/permission denied/i)
    await expect(
      runtimePool.query(`UPDATE public.visit_ledger SET reason = 'bad'`),
    ).rejects.toThrow(/permission denied/i)
  })

  it('verifies rally_api_role and rally_api_user are least-privilege and _prisma_migrations is locked down', async () => {
    const { rows } = await ownerPool.query<{
      rolname: string
      rolsuper: boolean
      rolcreatedb: boolean
      rolcreaterole: boolean
      rolbypassrls: boolean
    }>(
      `SELECT rolname, rolsuper, rolcreatedb, rolcreaterole, rolbypassrls
       FROM pg_roles
       WHERE rolname IN ('rally_api_role', 'rally_api_user')
       ORDER BY rolname`,
    )
    expect(rows).toHaveLength(2)
    for (const role of rows) {
      expect(role.rolsuper).toBe(false)
      expect(role.rolcreatedb).toBe(false)
      expect(role.rolcreaterole).toBe(false)
      expect(role.rolbypassrls).toBe(false)
    }

    const { rows: migGrants } = await ownerPool.query(
      `SELECT grantee, privilege_type
       FROM information_schema.role_table_grants
       WHERE table_schema = 'public'
         AND table_name = '_prisma_migrations'
         AND grantee IN ('PUBLIC', 'anon', 'authenticated')`,
    )
    expect(migGrants).toHaveLength(0)
  })

  it('verifies all 27 tables have RLS enabled, exact 60 policies scoped to rally_api_role, and default-deny for anon/authenticated', async () => {
    const { rows: rlsRows } = await ownerPool.query<{ tablename: string; rowsecurity: boolean }>(
      `SELECT tablename, rowsecurity
       FROM pg_tables
       WHERE schemaname = 'public' AND tablename = ANY($1::text[])
       ORDER BY tablename`,
      [ALL_APP_TABLES],
    )
    expect(rlsRows).toHaveLength(ALL_APP_TABLES.length)
    for (const row of rlsRows) {
      expect(row.rowsecurity).toBe(true)
    }

    const { rows: policyRows } = await ownerPool.query<{
      tablename: string
      policyname: string
      cmd: string
      roles: string[]
    }>(
      `SELECT tablename, policyname, cmd, roles::text[] AS roles
       FROM pg_policies
       WHERE schemaname = 'public'
       ORDER BY tablename, policyname`,
    )
    expect(policyRows).toEqual(EXPECTED_POLICIES)

    for (const role of ['anon', 'authenticated'] as const) {
      const { rows: roleCheck } = await ownerPool.query(`SELECT 1 FROM pg_roles WHERE rolname = $1`, [role])
      if (roleCheck.length === 0) continue

      const client = await ownerPool.connect()
      try {
        await client.query(`SET ROLE ${role}`)
        for (const table of ALL_APP_TABLES) {
          await expect(client.query(`SELECT * FROM public.${table} LIMIT 1`)).rejects.toThrow(
            /permission denied/i,
          )
        }
        await client.query('RESET ROLE')

        await client.query('BEGIN')
        await client.query(`GRANT SELECT ON public.membership_plans TO ${role}`)
        await client.query(`SET LOCAL ROLE ${role}`)
        const { rows } = await client.query<{ cnt: number }>('SELECT count(*)::int AS cnt FROM public.membership_plans')
        expect(rows[0]?.cnt).toBe(0)
        await client.query('ROLLBACK')
      } finally {
        await client.query('RESET ROLE').catch(() => undefined)
        client.release()
      }
    }
  })
})
