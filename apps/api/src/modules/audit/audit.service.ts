import type { Prisma } from '@prisma/client'

export type AuditLogInput = {
  actorId?: string | null
  actorRole?: string | null
  action: string
  entityType: string
  entityId: string
  branchId?: string | null
  requestId?: string | null
  reason?: string | null
  metadata?: Prisma.InputJsonValue
}

export type AuditLogWriter = {
  auditLog: {
    create: (args: Prisma.AuditLogCreateArgs) => Promise<unknown>
  }
}

/**
 * Append-only security & operational audit writer.
 * Compatible with both top-level PrismaClient and transaction client without
 * forcing TypeScript to expand the full `PrismaClient | TransactionClient` union.
 */
export async function recordAuditLog(
  client: AuditLogWriter,
  input: AuditLogInput,
): Promise<void> {
  await client.auditLog.create({
    data: {
      actorId: input.actorId ?? null,
      actorRole: input.actorRole ?? null,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId,
      branchId: input.branchId ?? null,
      requestId: input.requestId ?? null,
      reason: input.reason ?? null,
      metadataJson: input.metadata ?? {},
    },
  })
}
