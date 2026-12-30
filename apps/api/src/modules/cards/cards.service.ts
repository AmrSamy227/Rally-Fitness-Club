import crypto from 'node:crypto'
import type { PrismaClient } from '@prisma/client'
import type { DigitalCardDto } from '@rally/shared'

import { AppError } from '../../middleware/errors'
import { recordAuditLog } from '../audit/audit.service'

function getEncryptionKey(): Buffer {
  const raw =
    process.env.QR_TOKEN_SECRET?.trim() ||
    process.env.SUPABASE_SECRET_KEY?.trim() ||
    'rally-local-dev-qr-secret-key'
  return crypto.createHash('sha256').update(raw).digest()
}

export function hashCredentialToken(rawQrPayload: string): string {
  return crypto.createHash('sha256').update(rawQrPayload.trim()).digest('hex')
}

function encryptToken(plaintext: string): string {
  const iv = crypto.randomBytes(12)
  const cipher = crypto.createCipheriv('aes-256-gcm', getEncryptionKey(), iv)
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()])
  const tag = cipher.getAuthTag()
  return `${iv.toString('base64url')}.${tag.toString('base64url')}.${encrypted.toString('base64url')}`
}

function decryptToken(ciphertext: string | null): string | null {
  if (!ciphertext) return null
  try {
    const parts = ciphertext.split('.')
    if (parts.length !== 3) return null
    const [ivB64, tagB64, dataB64] = parts
    const decipher = crypto.createDecipheriv(
      'aes-256-gcm',
      getEncryptionKey(),
      Buffer.from(ivB64!, 'base64url'),
    )
    decipher.setAuthTag(Buffer.from(tagB64!, 'base64url'))
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(dataB64!, 'base64url')),
      decipher.final(),
    ])
    return decrypted.toString('utf8')
  } catch {
    return null
  }
}

function generateOpaqueCredentials(): {
  tokenPrefix: string
  rawQrPayload: string
  tokenHash: string
  tokenEncrypted: string
  barcodeValue: string
} {
  const tokenPrefix = crypto.randomBytes(4).toString('hex')
  const secret = crypto.randomBytes(24).toString('base64url')
  const rawQrPayload = `RLY1:${tokenPrefix}.${secret}`
  const tokenHash = hashCredentialToken(rawQrPayload)
  const tokenEncrypted = encryptToken(rawQrPayload)
  const randomDigits = String(crypto.randomInt(1000000000, 9999999999))
  const barcodeValue = `88${randomDigits}`
  return {
    tokenPrefix,
    rawQrPayload,
    tokenHash,
    tokenEncrypted,
    barcodeValue,
  }
}

function toDigitalCardDto(
  cred: {
    id: string
    memberId: string
    status: DigitalCardDto['status']
    tokenPrefix: string
    tokenEncrypted: string | null
    barcodeValue: string
    issuedAt: Date
    revokedAt: Date | null
    revokedReason: string | null
  },
  member: { memberNumber: string; fullName: string },
  explicitQrPayload?: string | null,
): DigitalCardDto {
  const qrPayload =
    cred.status === 'ACTIVE'
      ? (explicitQrPayload ?? decryptToken(cred.tokenEncrypted))
      : null

  return {
    credentialId: cred.id,
    memberId: cred.memberId,
    memberNumber: member.memberNumber,
    memberName: member.fullName,
    status: cred.status,
    tokenPrefix: cred.tokenPrefix,
    qrPayload,
    barcodeValue: cred.barcodeValue,
    issuedAt: cred.issuedAt.toISOString(),
    revokedAt: cred.revokedAt ? cred.revokedAt.toISOString() : null,
    revokedReason: cred.revokedReason,
  }
}

export async function getOrIssueOwnCard(
  prisma: PrismaClient,
  memberId: string,
): Promise<DigitalCardDto> {
  const member = await prisma.memberProfile.findUnique({
    where: { id: memberId },
    select: { id: true, memberNumber: true, fullName: true, status: true },
  })
  if (!member) {
    throw new AppError(404, 'NOT_FOUND', 'Member profile not found.')
  }

  const active = await prisma.accessCredential.findFirst({
    where: { memberId, status: 'ACTIVE' },
    orderBy: { issuedAt: 'desc' },
  })
  if (active) {
    return toDigitalCardDto(active, member)
  }

  // If member has a revoked card and no active card, do not silently un-revoke unless rotated or reissued
  const latestRevoked = await prisma.accessCredential.findFirst({
    where: { memberId, status: 'REVOKED' },
    orderBy: { revokedAt: 'desc' },
  })
  if (latestRevoked && member.status === 'SUSPENDED') {
    return toDigitalCardDto(latestRevoked, member, null)
  }

  return issueFreshCredential(prisma, member)
}

async function issueFreshCredential(
  prisma: PrismaClient,
  member: { id: string; memberNumber: string; fullName: string },
  replaceReason?: string,
): Promise<DigitalCardDto> {
  const generated = generateOpaqueCredentials()
  const now = new Date()

  const created = await prisma.$transaction(async (tx) => {
    await tx.accessCredential.updateMany({
      where: { memberId: member.id, status: 'ACTIVE' },
      data: {
        status: 'REPLACED',
        revokedAt: now,
        revokedReason: replaceReason ?? 'Rotated by member',
        tokenEncrypted: null,
      },
    })

    return tx.accessCredential.create({
      data: {
        memberId: member.id,
        tokenPrefix: generated.tokenPrefix,
        tokenHash: generated.tokenHash,
        tokenEncrypted: generated.tokenEncrypted,
        barcodeValue: generated.barcodeValue,
        status: 'ACTIVE',
        issuedAt: now,
      },
    })
  })

  return toDigitalCardDto(created, member, generated.rawQrPayload)
}

export async function rotateOwnCard(
  prisma: PrismaClient,
  memberId: string,
): Promise<DigitalCardDto> {
  const member = await prisma.memberProfile.findUnique({
    where: { id: memberId },
    select: { id: true, memberNumber: true, fullName: true, status: true },
  })
  if (!member) {
    throw new AppError(404, 'NOT_FOUND', 'Member profile not found.')
  }
  if (member.status !== 'ACTIVE') {
    throw new AppError(403, 'FORBIDDEN', 'Only active members can rotate their digital card.')
  }

  return issueFreshCredential(prisma, member, 'Rotated by member')
}

export async function adminRevokeMemberCard(
  prisma: PrismaClient,
  params: {
    memberId: string
    actorAuthUserId: string
    actorStaffId: string | null
    reason: string
    requestId?: string
  },
): Promise<{ revokedCount: number; memberId: string }> {
  const member = await prisma.memberProfile.findUnique({
    where: { id: params.memberId },
    select: { id: true, memberNumber: true },
  })
  if (!member) {
    throw new AppError(404, 'NOT_FOUND', 'Member profile not found.')
  }

  const now = new Date()
  const result = await prisma.$transaction(async (tx) => {
    const updated = await tx.accessCredential.updateMany({
      where: { memberId: params.memberId, status: 'ACTIVE' },
      data: {
        status: 'REVOKED',
        revokedAt: now,
        revokedReason: params.reason,
        tokenEncrypted: null,
      },
    })

    await recordAuditLog(tx, {
      actorRole: 'STAFF',
      actorId: params.actorStaffId ?? params.actorAuthUserId,
      action: 'CARD_REVOKED',
      entityType: 'access_credentials',
      entityId: params.memberId,
      reason: params.reason,
      metadata: {
        memberNumber: member.memberNumber,
        revokedCount: updated.count,
      },
      requestId: params.requestId,
    })

    return { revokedCount: updated.count, memberId: params.memberId }
  })

  return result
}
