import type { PrismaClient } from '@prisma/client'
import type { PublicBranchDto } from '@rally/shared'

import { findActiveBranches, type ListActiveBranchesParams } from './branches.repository'

function toStringRecord(value: unknown): Record<string, string> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {}
  const result: Record<string, string> = {}
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (typeof v === 'string') result[k] = v
  }
  return result
}

function toStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return value.filter((item): item is string => typeof item === 'string')
}

export async function listPublicActiveBranches(
  prisma: PrismaClient,
  params: ListActiveBranchesParams,
): Promise<{ items: PublicBranchDto[]; total: number }> {
  const { items, total } = await findActiveBranches(prisma, params)
  return {
    total,
    items: items.map((branch) => ({
      id: branch.id,
      code: branch.code,
      name: branch.name,
      city: branch.city,
      address: branch.address,
      phone: branch.phone,
      hours: toStringRecord(branch.hoursJson),
      amenities: toStringArray(branch.amenitiesJson),
      isDemo: branch.isDemo,
    })),
  }
}
