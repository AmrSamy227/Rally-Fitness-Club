import type { LocationStatus, Prisma, PrismaClient } from '@prisma/client'

export type ListMarketingLocationsParams = {
  region?: string
  status?: LocationStatus
  page: number
  limit: number
}

export async function findPublicMarketingLocations(
  prisma: PrismaClient,
  params: ListMarketingLocationsParams,
) {
  const skip = (params.page - 1) * params.limit
  const where: Prisma.MarketingLocationWhereInput = {
    isPublic: true,
    ...(params.region ? { region: { equals: params.region, mode: 'insensitive' } } : {}),
    ...(params.status ? { locationStatus: params.status } : {}),
  }

  const [items, total] = await Promise.all([
    prisma.marketingLocation.findMany({
      where,
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      skip,
      take: params.limit,
      select: {
        id: true,
        slug: true,
        name: true,
        city: true,
        region: true,
        displayAddress: true,
        lat: true,
        lng: true,
        locationStatus: true,
        hoursLabel: true,
        amenitiesPreview: true,
        imageUrl: true,
        sortOrder: true,
        operationalBranch: {
          select: {
            id: true,
            code: true,
            name: true,
            isActive: true,
          },
        },
      },
    }),
    prisma.marketingLocation.count({ where }),
  ])

  return { items, total }
}
