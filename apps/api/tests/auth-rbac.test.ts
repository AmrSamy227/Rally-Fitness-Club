import { randomUUID } from 'node:crypto'
import http from 'node:http'
import type { AddressInfo } from 'node:net'
import { PrismaClient } from '@prisma/client'
import { exportJWK, generateKeyPair, SignJWT } from 'jose'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import { createApp } from '../src/app'
import { loadEnv } from '../src/config/env'
import { createLogger } from '../src/config/logger'
import { createJwksTokenVerifier } from '../src/integrations/jwt'
import { requirePermission } from '../src/middleware/auth'
import { runSeed } from '../prisma/seed'

const runtimeUrl = process.env.DATABASE_URL
const ownerUrl = process.env.DIRECT_URL ?? runtimeUrl
const describeDb = runtimeUrl ? describe : describe.skip

describeDb('Phase 03 — Auth, JWKS verification, Guest Identity & Multi-Role RBAC', () => {
  const runtimePrisma = new PrismaClient({ datasources: { db: { url: runtimeUrl } } })
  const ownerPrisma = new PrismaClient({ datasources: { db: { url: ownerUrl } } })
  const logger = createLogger('silent')

  const testPrefix = `p03-${Date.now()}`
  const createdStaffAuthIds: string[] = []
  const createdMemberEmails: string[] = []

  let jwksServer: http.Server
  let jwksUrl = ''
  let issuer = 'https://rally-test.supabase.co/auth/v1'
  let signingKey: CryptoKey

  let app: ReturnType<typeof createApp>
  let roleIdByKey = new Map<string, string>()

  let ownerStaffId = ''
  let ownerAuthId = ''
  let adminAuthId = ''
  let multiRoleStaffId = ''
  let multiRoleAuthId = ''
  let suspendedAuthId = ''
  let verifiedMemberAuthId = ''
  let verifiedMemberEmail = ''
  let guestEmail = ''
  let unverifiedGuestEmail = ''

  async function signTestJwt(claims: {
    sub: string
    email: string
    email_verified?: boolean
    user_metadata?: Record<string, unknown>
    exp?: string
  }) {
    return new SignJWT({
      email: claims.email,
      email_verified: claims.email_verified ?? true,
      ...(claims.user_metadata ? { user_metadata: claims.user_metadata } : {}),
    })
      .setProtectedHeader({ alg: 'RS256', kid: 'rally-test-key' })
      .setIssuer(issuer)
      .setSubject(claims.sub)
      .setIssuedAt()
      .setExpirationTime(claims.exp ?? '1h')
      .sign(signingKey)
  }

  beforeAll(async () => {
    await runSeed(ownerPrisma)

    const roles = await ownerPrisma.role.findMany({ select: { id: true, key: true } })
    roleIdByKey = new Map(roles.map((r) => [r.key, r.id]))

    // Spin up ephemeral local JWKS server to verify jose remote JWKS end-to-end
    const { publicKey, privateKey } = await generateKeyPair('RS256')
    signingKey = privateKey
    const jwk = await exportJWK(publicKey)
    jwk.kid = 'rally-test-key'
    jwk.alg = 'RS256'
    jwk.use = 'sig'

    jwksServer = http.createServer((req, res) => {
      if (req.url === '/jwks.json') {
        res.writeHead(200, { 'Content-Type': 'application/json' })
        res.end(JSON.stringify({ keys: [jwk] }))
        return
      }
      res.writeHead(404)
      res.end()
    })

    await new Promise<void>((resolve) => jwksServer.listen(0, '127.0.0.1', resolve))
    const { port } = jwksServer.address() as AddressInfo
    jwksUrl = `http://127.0.0.1:${port}/jwks.json`
    issuer = 'https://rally-test.supabase.co/auth/v1'

    const env = loadEnv({
      NODE_ENV: 'production',
      PORT: '4000',
      LOG_LEVEL: 'silent',
      CORS_ORIGINS: 'http://localhost:3000',
      RATE_LIMIT_WINDOW_MS: '60000',
      RATE_LIMIT_MAX: '500',
      DATABASE_URL: runtimeUrl,
      SUPABASE_URL: 'https://rally-test.supabase.co',
      SUPABASE_JWKS_URL: jwksUrl,
    })

    const verifyToken = createJwksTokenVerifier(env)
    app = createApp({
      env,
      prisma: runtimePrisma,
      logger,
      verifyToken,
      mountTestRoutes: (router, { requireAuth }) => {
        router.get(
          '/_test/checkin',
          requireAuth,
          requirePermission('reception:checkin'),
          (_req, res) => {
            res.status(200).json({ data: { ok: true, area: 'checkin' } })
          },
        )
        router.get(
          '/_test/pos-sell',
          requireAuth,
          requirePermission('pos:sell'),
          (_req, res) => {
            res.status(200).json({ data: { ok: true, area: 'pos' } })
          },
        )
      },
    })

    // Seed isolated staff fixtures
    ownerAuthId = randomUUID()
    adminAuthId = randomUUID()
    multiRoleAuthId = randomUUID()
    suspendedAuthId = randomUUID()
    createdStaffAuthIds.push(ownerAuthId, adminAuthId, multiRoleAuthId, suspendedAuthId)

    const ownerStaff = await ownerPrisma.staffProfile.create({
      data: {
        authUserId: ownerAuthId,
        emailNormalized: `${testPrefix}-owner@example.com`,
        fullName: 'Test Owner',
        status: 'ACTIVE',
      },
    })
    ownerStaffId = ownerStaff.id
    await ownerPrisma.staffRole.create({
      data: { staffId: ownerStaff.id, roleId: roleIdByKey.get('OWNER_SUPER_ADMIN')! },
    })

    const adminStaff = await ownerPrisma.staffProfile.create({
      data: {
        authUserId: adminAuthId,
        emailNormalized: `${testPrefix}-admin@example.com`,
        fullName: 'Test Admin',
        status: 'ACTIVE',
      },
    })
    await ownerPrisma.staffRole.create({
      data: { staffId: adminStaff.id, roleId: roleIdByKey.get('ADMIN')! },
    })
    // Give admin a DENY override on staff:manage? No — give DENY on pos:sell to test cannot remove own DENY
    const posSellPerm = await ownerPrisma.permission.findUniqueOrThrow({ where: { key: 'pos:sell' } })
    await ownerPrisma.staffPermissionOverride.create({
      data: {
        staffId: adminStaff.id,
        permissionId: posSellPerm.id,
        effect: 'DENY',
        reason: 'Test own DENY guard',
        updatedByStaffId: ownerStaff.id,
      },
    })

    const multiRoleStaff = await ownerPrisma.staffProfile.create({
      data: {
        authUserId: multiRoleAuthId,
        emailNormalized: `${testPrefix}-combo@example.com`,
        fullName: 'Test Combo Staff',
        status: 'ACTIVE',
      },
    })
    multiRoleStaffId = multiRoleStaff.id
    await ownerPrisma.staffRole.createMany({
      data: [
        { staffId: multiRoleStaff.id, roleId: roleIdByKey.get('RECEPTIONIST')! },
        { staffId: multiRoleStaff.id, roleId: roleIdByKey.get('STORE_EMPLOYEE')! },
      ],
    })

    const suspendedStaff = await ownerPrisma.staffProfile.create({
      data: {
        authUserId: suspendedAuthId,
        emailNormalized: `${testPrefix}-offboard@example.com`,
        fullName: 'Test Offboarded',
        status: 'OFFBOARDED',
      },
    })
    await ownerPrisma.staffRole.create({
      data: { staffId: suspendedStaff.id, roleId: roleIdByKey.get('RECEPTIONIST')! },
    })

    verifiedMemberAuthId = randomUUID()
    verifiedMemberEmail = `${testPrefix}-verified@example.com`
    guestEmail = `${testPrefix}-guest@example.com`
    unverifiedGuestEmail = `${testPrefix}-unverified@example.com`
    createdMemberEmails.push(verifiedMemberEmail, guestEmail, unverifiedGuestEmail)

    await ownerPrisma.memberProfile.create({
      data: {
        memberNumber: `RLY-T-${Math.floor(10000 + Math.random() * 89999)}`,
        authUserId: verifiedMemberAuthId,
        identityStatus: 'VERIFIED',
        emailNormalized: verifiedMemberEmail,
        emailVerifiedAt: new Date(),
        fullName: 'Verified Member Fixture',
        status: 'ACTIVE',
      },
    })
  })

  afterAll(async () => {
    await ownerPrisma.memberProfile.deleteMany({
      where: { emailNormalized: { in: createdMemberEmails } },
    })
    await ownerPrisma.staffProfile.deleteMany({
      where: { authUserId: { in: createdStaffAuthIds } },
    })
    await new Promise<void>((resolve) => jwksServer.close(() => resolve()))
    await runtimePrisma.$disconnect()
    await ownerPrisma.$disconnect()
  })

  it('rejects missing and invalid/expired tokens with 401 UNAUTHORIZED', async () => {
    const missing = await request(app).get('/api/v1/auth/me').expect(401)
    expect(missing.body.error.code).toBe('UNAUTHORIZED')

    const bogus = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', 'Bearer not-a-real-jwt')
      .expect(401)
    expect(bogus.body.error.code).toBe('UNAUTHORIZED')

    const expiredToken = await signTestJwt({
      sub: ownerAuthId,
      email: `${testPrefix}-owner@example.com`,
      exp: '0s',
    })
    const expired = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${expiredToken}`)
      .expect(401)
    expect(expired.body.error.code).toBe('UNAUTHORIZED')
  })

  it('completely ignores spoofed user_metadata.role in verified JWT', async () => {
    const spoofToken = await signTestJwt({
      sub: verifiedMemberAuthId,
      email: verifiedMemberEmail,
      user_metadata: { role: 'OWNER_SUPER_ADMIN', roles: ['OWNER_SUPER_ADMIN'] },
    })

    const meRes = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${spoofToken}`)
      .expect(200)

    expect(meRes.body.data.roles).toEqual(['MEMBER'])
    expect(meRes.body.data.staff).toBeNull()
    expect(meRes.body.data.effectivePermissions).toEqual([])

    const adminRes = await request(app)
      .get('/api/v1/admin/roles')
      .set('Authorization', `Bearer ${spoofToken}`)
      .expect(403)
    expect(adminRes.body.error.code).toBe('FORBIDDEN')
  })

  it('resolves multi-role union permissions and enforces DENY-always-wins override', async () => {
    const comboToken = await signTestJwt({
      sub: multiRoleAuthId,
      email: `${testPrefix}-combo@example.com`,
    })
    const ownerToken = await signTestJwt({
      sub: ownerAuthId,
      email: `${testPrefix}-owner@example.com`,
    })

    // Both RECEPTIONIST (attendance:checkin) and STORE_EMPLOYEE (pos:sell) permissions work
    await request(app)
      .get('/api/v1/_test/checkin')
      .set('Authorization', `Bearer ${comboToken}`)
      .expect(200)
    await request(app)
      .get('/api/v1/_test/pos-sell')
      .set('Authorization', `Bearer ${comboToken}`)
      .expect(200)

    // Owner applies DENY override on pos:sell
    await request(app)
      .patch(`/api/v1/admin/staff/${multiRoleStaffId}`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        overrides: [{ permissionKey: 'pos:sell', effect: 'DENY', reason: 'Cashier shift audit' }],
        reason: 'Restrict POS during audit',
      })
      .expect(200)

    // DENY immediately wins over STORE_EMPLOYEE role grant while RECEPTIONIST stays intact
    await request(app)
      .get('/api/v1/_test/pos-sell')
      .set('Authorization', `Bearer ${comboToken}`)
      .expect(403)
    await request(app)
      .get('/api/v1/_test/checkin')
      .set('Authorization', `Bearer ${comboToken}`)
      .expect(200)

    // Confirm owner action logged in append-only audit_logs
    const auditRows = await runtimePrisma.auditLog.findMany({
      where: { entityType: 'staff_profiles', entityId: multiRoleStaffId },
      orderBy: { createdAt: 'desc' },
    })
    expect(auditRows.some((a) => a.action === 'staff:updated')).toBe(true)
  })

  it('immediately blocks OFFBOARDED staff even with a valid unexpired JWT', async () => {
    const token = await signTestJwt({
      sub: suspendedAuthId,
      email: `${testPrefix}-offboard@example.com`,
    })
    const res = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .expect(403)
    expect(res.body.error.code).toBe('FORBIDDEN')
  })

  it('enforces anti-escalation rules: non-owner cannot assign OWNER_SUPER_ADMIN or remove own DENY', async () => {
    const adminToken = await signTestJwt({
      sub: adminAuthId,
      email: `${testPrefix}-admin@example.com`,
    })

    // Cannot grant OWNER_SUPER_ADMIN to someone else
    const grantOwner = await request(app)
      .patch(`/api/v1/admin/staff/${multiRoleStaffId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ roleIds: [roleIdByKey.get('OWNER_SUPER_ADMIN')!] })
      .expect(403)
    expect(grantOwner.body.error.code).toBe('FORBIDDEN')

    // Cannot modify owner profile
    await request(app)
      .patch(`/api/v1/admin/staff/${ownerStaffId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'SUSPENDED' })
      .expect(403)

    // Cannot remove own DENY override
    const adminStaff = await ownerPrisma.staffProfile.findUniqueOrThrow({
      where: { authUserId: adminAuthId },
    })
    const selfRemoveDeny = await request(app)
      .patch(`/api/v1/admin/staff/${adminStaff.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ overrides: [] })
      .expect(403)
    expect(selfRemoveDeny.body.error.code).toBe('FORBIDDEN')
  })

  it('implements Correction A guest identity: creates/reuses PROVISIONAL, returns 409 SIGN_IN_REQUIRED on verified email with zero leak', async () => {
    // 1. Creates new PROVISIONAL profile
    const createRes = await request(app)
      .post('/api/v1/identity/provisional')
      .send({ fullName: 'Guest Runner', email: guestEmail.toUpperCase() })
      .expect(201)

    expect(createRes.body.data.identityStatus).toBe('PROVISIONAL')
    expect(createRes.body.data.reusedExisting).toBe(false)
    const guestMemberId = createRes.body.data.memberId

    // 2. Reuses unlinked PROVISIONAL profile safely
    const reuseRes = await request(app)
      .post('/api/v1/identity/provisional')
      .send({ fullName: 'Guest Runner Again', email: guestEmail })
      .expect(200)
    expect(reuseRes.body.data.memberId).toBe(guestMemberId)
    expect(reuseRes.body.data.reusedExisting).toBe(true)

    // 3. Verified email returns 409 SIGN_IN_REQUIRED with ZERO profile leak
    const conflictRes = await request(app)
      .post('/api/v1/identity/provisional')
      .send({ fullName: 'Attacker Probe', email: verifiedMemberEmail })
      .expect(409)
    expect(conflictRes.body.error.code).toBe('SIGN_IN_REQUIRED')
    expect(JSON.stringify(conflictRes.body)).not.toContain('Verified Member Fixture')
    expect(JSON.stringify(conflictRes.body)).not.toContain(verifiedMemberAuthId)
  })

  it('requires verified email to claim a PROVISIONAL profile and allows self-scope GET/PATCH /members/me', async () => {
    // Seed an unlinked provisional guest to test unverified rejection then verified claim
    await request(app)
      .post('/api/v1/identity/provisional')
      .send({ fullName: 'Claim Candidate', email: unverifiedGuestEmail })
      .expect(201)

    const claimantAuthId = randomUUID()
    const unverifiedToken = await signTestJwt({
      sub: claimantAuthId,
      email: unverifiedGuestEmail,
      email_verified: false,
    })

    // Unverified claim rejected (403)
    await request(app)
      .post('/api/v1/auth/claim-provisional')
      .set('Authorization', `Bearer ${unverifiedToken}`)
      .send({ email: unverifiedGuestEmail })
      .expect(403)

    // Verified claim links authUserId and flips identityStatus -> VERIFIED
    const verifiedClaimToken = await signTestJwt({
      sub: claimantAuthId,
      email: unverifiedGuestEmail,
      email_verified: true,
    })
    const claimedRes = await request(app)
      .post('/api/v1/auth/claim-provisional')
      .set('Authorization', `Bearer ${verifiedClaimToken}`)
      .send({ email: unverifiedGuestEmail })
      .expect(200)
    expect(claimedRes.body.data.identityStatus).toBe('VERIFIED')
    expect(claimedRes.body.data.authUserId).toBe(claimantAuthId)

    // Idempotent second claim by same owner returns own profile
    const repeatRes = await request(app)
      .post('/api/v1/auth/claim-provisional')
      .set('Authorization', `Bearer ${verifiedClaimToken}`)
      .send({ email: unverifiedGuestEmail })
      .expect(200)
    expect(repeatRes.body.data.id).toBe(claimedRes.body.data.id)

    // Self-scope GET & PATCH /api/v1/members/me
    const getSelf = await request(app)
      .get('/api/v1/members/me')
      .set('Authorization', `Bearer ${verifiedClaimToken}`)
      .expect(200)
    expect(getSelf.body.data.email).toBe(unverifiedGuestEmail)

    const patchSelf = await request(app)
      .patch('/api/v1/members/me')
      .set('Authorization', `Bearer ${verifiedClaimToken}`)
      .send({ fullName: 'Verified Claimed Athlete', trainingMode: 'WITH_TRAINER' })
      .expect(200)
    expect(patchSelf.body.data.fullName).toBe('Verified Claimed Athlete')
    expect(patchSelf.body.data.trainingMode).toBe('WITH_TRAINER')

    // Confirm audit trail recorded claim + self-update
    const claimAudits = await runtimePrisma.auditLog.findMany({
      where: { entityType: 'member_profiles', entityId: claimedRes.body.data.id },
    })
    const actions = claimAudits.map((a) => a.action)
    expect(actions).toContain('identity:provisional_claimed')
    expect(actions).toContain('member:profile_updated_self')
  })

  it('enforces safe staff invitation guardrails, anti-escalation, and idempotent provisioning', async () => {
    const ownerToken = await signTestJwt({
      sub: ownerAuthId,
      email: `${testPrefix}-owner@example.com`,
    })
    const adminToken = await signTestJwt({
      sub: adminAuthId,
      email: `${testPrefix}-admin@example.com`,
    })

    const rolesRes = await request(app)
      .get('/api/v1/admin/roles')
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200)
    const ownerRole = rolesRes.body.data.find((r: { key: string }) => r.key === 'OWNER_SUPER_ADMIN')
    const receptionRole = rolesRes.body.data.find((r: { key: string }) => r.key === 'RECEPTIONIST')

    // 1. Safe default: disabled when STAFF_INVITATIONS_ENABLED=false
    const disabledRes = await request(app)
      .post('/api/v1/admin/staff/invite')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        email: `${testPrefix}-invite-disabled@example.com`,
        fullName: 'Disabled Invite Test',
        roleIds: [receptionRole.id],
      })
      .expect(503)
    expect(disabledRes.body.error.code).toBe('CONFLICT')

    // 2. Enabled app with mocked Supabase Admin
    const invitedEmail = `${testPrefix}-invited-staff@example.com`
    const invitedAuthId = crypto.randomUUID()
    let inviteCalls = 0
    const mockSupabaseAdmin = {
      auth: {
        admin: {
          listUsers: async () => ({ data: { users: [] }, error: null }),
          inviteUserByEmail: async () => {
            inviteCalls += 1
            return { data: { user: { id: invitedAuthId, email: invitedEmail } }, error: null }
          },
        },
      },
    } as unknown as Parameters<typeof createApp>[0]['supabaseAdmin']

    const inviteEnv = loadEnv({
      NODE_ENV: 'test',
      LOG_LEVEL: 'silent',
      DATABASE_URL: runtimeUrl,
      SUPABASE_URL: 'https://rally-test.supabase.co',
      SUPABASE_JWKS_URL: jwksUrl,
      STAFF_INVITATIONS_ENABLED: 'true',
      PUBLIC_APP_URL: 'https://rally-club.example.com',
    })
    const inviteApp = createApp({
      env: inviteEnv,
      prisma: runtimePrisma,
      logger,
      verifyToken: createJwksTokenVerifier(inviteEnv),
      supabaseAdmin: mockSupabaseAdmin,
    })

    // 2a. Non-owner ADMIN cannot invite OWNER_SUPER_ADMIN
    const escRes = await request(inviteApp)
      .post('/api/v1/admin/staff/invite')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        email: `${testPrefix}-esc-owner@example.com`,
        fullName: 'Escalated Owner',
        roleIds: [ownerRole.id],
      })
      .expect(403)
    expect(escRes.body.error.code).toBe('FORBIDDEN')

    // 2b. Owner invites Receptionist -> 201 + StaffProfile + AuditLog
    const firstInvite = await request(inviteApp)
      .post('/api/v1/admin/staff/invite')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        email: invitedEmail,
        fullName: 'Invited Receptionist',
        roleIds: [receptionRole.id],
      })
      .expect(201)
    expect(firstInvite.body.data.created).toBe(true)
    expect(firstInvite.body.data.invitationStatus).toBe('INVITED')
    expect(firstInvite.body.data.staff.authUserId).toBe(invitedAuthId)
    expect(inviteCalls).toBe(1)

    // 2c. Retry is idempotent and does NOT call inviteUserByEmail again
    const retryInvite = await request(inviteApp)
      .post('/api/v1/admin/staff/invite')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({
        email: invitedEmail,
        fullName: 'Invited Receptionist',
        roleIds: [receptionRole.id],
      })
      .expect(200)
    expect(retryInvite.body.data.created).toBe(false)
    expect(retryInvite.body.data.invitationStatus).toBe('ALREADY_PROVISIONED')
    expect(inviteCalls).toBe(1)
  })
})
