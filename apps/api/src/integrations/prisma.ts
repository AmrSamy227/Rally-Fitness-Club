import { PrismaClient } from '@prisma/client'

let singletonPrisma: PrismaClient | null = null

export function createPrismaClient(databaseUrl?: string): PrismaClient {
  if (databaseUrl) {
    return new PrismaClient({
      datasources: { db: { url: databaseUrl } },
    })
  }
  return new PrismaClient()
}

export function getPrisma(databaseUrl?: string): PrismaClient {
  if (!singletonPrisma) {
    singletonPrisma = createPrismaClient(databaseUrl)
  }
  return singletonPrisma
}

export async function disconnectPrisma(): Promise<void> {
  if (singletonPrisma) {
    await singletonPrisma.$disconnect()
    singletonPrisma = null
  }
}

export async function checkDatabaseReadiness(prisma: PrismaClient): Promise<boolean> {
  try {
    await prisma.$queryRaw`SELECT 1`
    return true
  } catch {
    return false
  }
}
