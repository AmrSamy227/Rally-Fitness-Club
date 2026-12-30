import { PrismaClient } from '@prisma/client'
import pg from 'pg'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { runSeed } from '../prisma/seed'

const runtimeUrl = process.env.DATABASE_URL
const ownerUrl = process.env.DIRECT_URL
const describeDb = runtimeUrl && ownerUrl ? describe : describe.skip

const FOUNDATION_TABLES = [
  'branches',
  'marketing_locations',
  'roles',
  'permissions',
  'role_permissions',
  'audit_logs',
  'idempotency_keys',
  'site_settings',
  'member_profiles',
  'staff_profiles',
  'staff_roles',
  'staff_permission_overrides',
]

const EXPECTED_POLICIES = [
  { tablename: 'audit_logs', policyname: 'rally_api_audit_logs_insert', cmd: 'INSERT', roles: ['rally_api_role'] },
  { tablename: 'audit_logs', policyname: 'rally_api_audit_logs_select', cmd: 'SELECT', roles: ['rally_api_role'] },
  { tablename: 'branches', policyname: 'rally_api_branches_select', cmd: 'SELECT', roles: ['rally_api_role'] },
  { tablename: 'idempotency_keys', policyname: 'rally_api_idempotency_keys_all', cmd: 'ALL', roles: ['rally_api_role'] },
  { tablename: 'marketing_locations', policyname: 'rally_api_marketing_locations_select', cmd: 'SELECT', roles: ['rally_api_role'] },
  { tablename: 'member_profiles', policyname: 'rally_api_member_profiles_insert', cmd: 'INSERT', roles: ['rally_api_role'] },
  { tablename: 'member_profiles', policyname: 'rally_api_member_profiles_select', cmd: 'SELECT', roles: ['rally_api_role'] },
  { tablename: 'member_profiles', policyname: 'rally_api_member_profiles_update', cmd: 'UPDATE', roles: ['rally_api_role'] },
  { tablename: 'permissions', policyname: 'rally_api_permissions_select', cmd: 'SELECT', roles: ['rally_api_role'] },
  { tablename: 'role_permissions', policyname: 'rally_api_role_permissions_select', cmd: 'SELECT', roles: ['rally_api_role'] },
  { tablename: 'roles', policyname: 'rally_api_roles_select', cmd: 'SELECT', roles: ['rally_api_role'] },
  { tablename: 'site_settings', policyname: 'rally_api_site_settings_select', cmd: 'SELECT', roles: ['rally_api_role'] },
  { tablename: 'staff_permission_overrides', policyname: 'rally_api_staff_permission_overrides_all', cmd: 'ALL', roles: ['rally_api_role'] },
  { tablename: 'staff_profiles', policyname: 'rally_api_staff_profiles_insert', cmd: 'INSERT', roles: ['rally_api_role'] },
  { tablename: 'staff_profiles', policyname: 'rally_api_staff_profiles_select', cmd: 'SELECT', roles: ['rally_api_role'] },
  { tablename: 'staff_profiles', policyname: 'rally_api_staff_profiles_update', cmd: 'UPDATE', roles: ['rally_api_role'] },
  { tablename: 'staff_roles', policyname: 'rally_api_staff_roles_delete', cmd: 'DELETE', roles: ['rally_api_role'] },
  { tablename: 'staff_roles', policyname: 'rally_api_staff_roles_insert', cmd: 'INSERT', roles: ['rally_api_role'] },
  { tablename: 'staff_roles', policyname: 'rally_api_staff_roles_select', cmd: 'SELECT', roles: ['rally_api_role'] },
]

describeDb('Database foundation, seed idempotency, least-privilege role & RLS', () => {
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

    const preserved = await ownerPrisma.siteSetting.findUniqueOrThrow({
      where: { key: 'pt_cancel_cutoff_hours' },
    })
    expect(preserved.valueJson).toBe(24)
    expect(preserved.updatedByActorId).toBe('admin-test')

    // Restore clean seeded default
    await ownerPrisma.siteSetting.update({
      where: { key: 'pt_cancel_cutoff_hours' },
      data: { valueJson: 12, updatedByActorId: 'system-seed' },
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

    await expect(
      ownerPrisma.marketingLocation.create({
        data: {
          slug: 'zayed-october',
          name: 'Duplicate Slug',
          city: 'Giza',
          region: 'Giza',
          displayAddress: 'Dup',
          lat: '30.000000',
          lng: '31.000000',
          locationStatus: 'PROPOSED',
          hoursLabel: 'TBD',
        },
      }),
    ).rejects.toThrow()
  })

  it('enforces append-only audit_logs via trigger and privileges', async () => {
    const entry = await runtimePrisma.auditLog.create({
      data: {
        actorId: 'test-actor',
        actorRole: 'SYSTEM',
        action: 'phase02:verify_append_only',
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

    await expect(
      runtimePool.query(`UPDATE public.audit_logs SET reason = 'tampered' WHERE id = $1`, [entry.id]),
    ).rejects.toThrow(/permission denied|append-only/)

    await expect(
      runtimePool.query(`DELETE FROM public.audit_logs WHERE id = $1`, [entry.id]),
    ).rejects.toThrow(/permission denied|append-only/)
  })

  it('enforces exact Phase 02 + Phase 03 per-table CRUD grants on rally_api_user', async () => {
    const who = await runtimePool.query<{ current_user: string }>('SELECT current_user')
    expect(who.rows[0]?.current_user).toBe('rally_api_user')

    // SELECT succeeds on all 12 tables under rally_api_user
    for (const table of FOUNDATION_TABLES) {
      const res = await runtimePool.query(`SELECT count(*)::int AS cnt FROM public.${table}`)
      expect(res.rows[0]?.cnt).toBeGreaterThanOrEqual(0)
    }

    // No hard DELETE allowed on member_profiles or staff_profiles
    await expect(
      runtimePool.query(`DELETE FROM public.member_profiles`),
    ).rejects.toThrow(/permission denied/i)
    await expect(
      runtimePool.query(`DELETE FROM public.staff_profiles`),
    ).rejects.toThrow(/permission denied/i)

    // Write operations are forbidden on read-only Phase 02 catalog/showcase tables
    await expect(
      runtimePool.query(
        `INSERT INTO public.branches (code, name, city, address, phone) VALUES ('x', 'x', 'x', 'x', 'x')`,
      ),
    ).rejects.toThrow(/permission denied/i)
    await expect(
      runtimePool.query(`UPDATE public.branches SET name = 'Hacked'`),
    ).rejects.toThrow(/permission denied/i)
    await expect(
      runtimePool.query(`DELETE FROM public.branches`),
    ).rejects.toThrow(/permission denied/i)
    await expect(
      runtimePool.query(`UPDATE public.marketing_locations SET name = 'Hacked'`),
    ).rejects.toThrow(/permission denied/i)
    await expect(
      runtimePool.query(`INSERT INTO public.permissions (key, domain) VALUES ('evil:write', 'evil')`),
    ).rejects.toThrow(/permission denied/i)
    await expect(
      runtimePool.query(`UPDATE public.site_settings SET value_json = 'false'::jsonb WHERE key = 'demo_mode'`),
    ).rejects.toThrow(/permission denied/i)

    // Full CRUD succeeds on idempotency_keys under rally_api_user
    const key = `grant-test-${Date.now()}`
    await runtimePool.query(
      `INSERT INTO public.idempotency_keys (scope, key, request_hash, expires_at)
       VALUES ('grant:test', $1, 'hash', NOW() + interval '1 hour')`,
      [key],
    )
    await runtimePool.query(
      `UPDATE public.idempotency_keys SET status = 'COMPLETED', response_status = 200 WHERE scope = 'grant:test' AND key = $1`,
      [key],
    )
    const del = await runtimePool.query(
      `DELETE FROM public.idempotency_keys WHERE scope = 'grant:test' AND key = $1`,
      [key],
    )
    expect(del.rowCount).toBe(1)
  })

  it('verifies rally_api_role and runtime login user are least-privilege (no superuser, no bypassrls, no DDL)', async () => {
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

    const { rows: fnRows } = await ownerPool.query<{ proconfig: string[] | null; prosecdef: boolean }>(
      `SELECT p.proconfig, p.prosecdef
       FROM pg_proc p
       JOIN pg_namespace n ON n.oid = p.pronamespace
       WHERE n.nspname = 'public' AND p.proname = 'prevent_audit_log_mutation'`,
    )
    expect(fnRows).toHaveLength(1)
    expect(fnRows[0]?.prosecdef).toBe(false)
    expect(fnRows[0]?.proconfig ?? []).toContain('search_path=""')

    const { rows: migGrants } = await ownerPool.query<{ grantee: string; privilege_type: string }>(
      `SELECT grantee, privilege_type
       FROM information_schema.role_table_grants
       WHERE table_schema = 'public'
         AND table_name = '_prisma_migrations'
         AND grantee IN ('PUBLIC', 'anon', 'authenticated')`,
    )
    expect(migGrants).toHaveLength(0)

    await expect(
      runtimePool.query(`CREATE TABLE public.should_fail_ddl (id int)`),
    ).rejects.toThrow(/permission denied/)
  })

  it('verifies exact 19 RLS policies, default-deny privileges, and 0-row RLS fallback for anon/authenticated', async () => {
    const { rows: rlsRows } = await ownerPool.query<{ tablename: string; rowsecurity: boolean }>(
      `SELECT tablename, rowsecurity
       FROM pg_tables
       WHERE schemaname = 'public' AND tablename = ANY($1::text[])
       ORDER BY tablename`,
      [FOUNDATION_TABLES],
    )
    expect(rlsRows).toHaveLength(FOUNDATION_TABLES.length)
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

    const normalizedPolicies = policyRows.map((p) => ({
      tablename: p.tablename,
      policyname: p.policyname,
      cmd: p.cmd,
      roles: p.roles,
    }))
    expect(normalizedPolicies).toEqual(EXPECTED_POLICIES)

    for (const role of ['anon', 'authenticated'] as const) {
      const { rows: roleCheck } = await ownerPool.query(`SELECT 1 FROM pg_roles WHERE rolname = $1`, [role])
      if (roleCheck.length === 0) continue

      const client = await ownerPool.connect()
      try {
        // Layer A: direct privilege denial
        await client.query(`SET ROLE ${role}`)
        for (const table of FOUNDATION_TABLES) {
          await expect(client.query(`SELECT * FROM public.${table} LIMIT 1`)).rejects.toThrow(
            /permission denied/i,
          )
        }
        await client.query('RESET ROLE')

        // Layer B: defense-in-depth — even if SELECT were accidentally granted, RLS still returns 0 rows
        await client.query('BEGIN')
        await client.query(`GRANT SELECT ON public.branches TO ${role}`)
        await client.query(`SET LOCAL ROLE ${role}`)
        const { rows } = await client.query<{ cnt: number }>('SELECT count(*)::int AS cnt FROM public.branches')
        expect(rows[0]?.cnt).toBe(0)
        await client.query('ROLLBACK')
      } finally {
        await client.query('RESET ROLE').catch(() => undefined)
        client.release()
      }
    }
  })
})
