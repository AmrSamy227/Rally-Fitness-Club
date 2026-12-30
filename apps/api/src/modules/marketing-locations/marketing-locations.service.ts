import type { PrismaClient } from '@prisma/client'
import type { PublicMarketingLocationDto } from '@rally/shared'

import {
  findPublicMarketingLocations,
  type ListMarketingLocationsParams,
} from './marketing-locations.repository'

export async function listPublicMarketingLocations(
  prisma: PrismaClient,
  params: ListMarketingLocationsParams,
): Promise<{ items: PublicMarketingLocationDto[]; total: number }> {
  const { items, total } = await findPublicMarketingLocations(prisma, params)

  return {
    total,
    items: items.map((loc) => ({
      id: loc.id,
      slug: loc.slug,
      name: loc.name,
      city: loc.city,
      region: loc.region,
      displayAddress: loc.displayAddress,
      lat: loc.lat.toFixed(6),
      lng: loc.lng.toFixed(6),
      locationStatus: loc.locationStatus,
      hoursLabel: loc.hoursLabel,
      amenitiesPreview: loc.amenitiesPreview,
      imageUrl: loc.imageUrl,
      sortOrder: loc.sortOrder,
      operationalBranch:
        loc.operationalBranch && loc.operationalBranch.isActive
          ? {
              id: loc.operationalBranch.id,
              code: loc.operationalBranch.code,
              name: loc.operationalBranch.name,
            }
          : null,
    })),
  }
}
