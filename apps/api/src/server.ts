import type { Server } from 'node:http'

import { createApp } from './app'
import { loadEnv } from './config/env'
import { createLogger } from './config/logger'
import { disconnectPrisma, getPrisma } from './integrations/prisma'
import { getSupabaseAdminClient, getSupabaseConfigSummary } from './integrations/supabase'
import { runLifecycleSweep } from './modules/memberships/lifecycle.service'

export function startServer(): Server {
  const env = loadEnv()
  const logger = createLogger(env.LOG_LEVEL)
  const prisma = getPrisma(env.DATABASE_URL)
  const supabaseAdmin = getSupabaseAdminClient(env)

  const app = createApp({ env, prisma, logger, supabaseAdmin })

  const server = app.listen(env.PORT, () => {
    logger.info(
      {
        port: env.PORT,
        nodeEnv: env.NODE_ENV,
        supabase: getSupabaseConfigSummary(env),
        databaseConfigured: Boolean(env.DATABASE_URL),
      },
      'RALLY API server started',
    )
  })

  // Optional idempotent background lifecycle sweep (disabled when interval <= 0 or in test env)
  const sweepTimer =
    env.NODE_ENV !== 'test' && env.LIFECYCLE_SWEEP_INTERVAL_MS > 0 && env.DATABASE_URL
      ? setInterval(() => {
          void runLifecycleSweep(prisma).catch((err) => {
            logger.error({ err }, 'Scheduled lifecycle sweep failed')
          })
        }, env.LIFECYCLE_SWEEP_INTERVAL_MS)
      : null
  sweepTimer?.unref()

  let shuttingDown = false
  const shutdown = async (signal: string) => {
    if (shuttingDown) return
    shuttingDown = true
    if (sweepTimer) clearInterval(sweepTimer)
    logger.info({ signal }, 'Graceful shutdown initiated')

    server.close(async (closeErr) => {
      if (closeErr) {
        logger.error({ err: closeErr }, 'Error while closing HTTP server')
      }
      await disconnectPrisma()
      logger.info('HTTP server and Prisma disconnected cleanly')
      process.exit(closeErr ? 1 : 0)
    })

    setTimeout(() => {
      logger.error('Graceful shutdown timed out; forcing exit')
      process.exit(1)
    }, 10_000).unref()
  }

  process.on('SIGINT', () => {
    void shutdown('SIGINT')
  })
  process.on('SIGTERM', () => {
    void shutdown('SIGTERM')
  })

  return server
}
