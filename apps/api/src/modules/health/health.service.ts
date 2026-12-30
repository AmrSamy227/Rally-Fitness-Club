import type { PrismaClient } from '@prisma/client'
import type { HealthDto } from '@rally/shared'

import { checkDatabaseReadiness } from '../../integrations/prisma'

export async function getHealthStatus(prisma: PrismaClient, version = '0.1.0'): Promise<HealthDto> {
  const dbReady = await checkDatabaseReadiness(prisma)
  return {
    status: dbReady ? 'ok' : 'degraded',
    service: 'rally-api',
    version,
    timestamp: new Date().toISOString(),
    database: {
      status: dbReady ? 'up' : 'down',
    },
  }
}
