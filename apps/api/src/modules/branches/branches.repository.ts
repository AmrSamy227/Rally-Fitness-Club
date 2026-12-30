import type { PrismaClient } from '@prisma/client'

export type ListActiveBranchesParams = {
  page: number
  limit: number
}

export async function findActiveBranches(prisma: PrismaClient, params: ListActiveBranchesParams) {
  const skip = (params.page - 1) * params.limit
  const where = { isActive: true }

  const [items, total] = await Promise.all([
    prisma.branch.findMany({
      where,
      orderBy: { name: 'asc' },
      skip,
      take: params.limit,
      select: {
        id: true,
        code: true,
        name: true,
        city: true,
        address: true,
        phone: true,
        hoursJson: true,
        amenitiesJson: true,
        isDemo: true,
      },
    }),
    prisma.branch.count({ where }),
  ])

  return { items, total }
}
