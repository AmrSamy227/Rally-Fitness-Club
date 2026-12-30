import express, { Router, type Express } from 'express'
import cors from 'cors'
import rateLimit from 'express-rate-limit'
import helmet from 'helmet'
import type { PrismaClient } from '@prisma/client'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { ApiErrorResponse } from '@rally/shared'
import type { Logger } from 'pino'

import type { AppEnv } from './config/env'
import { createLogger } from './config/logger'
import { createJwksTokenVerifier, type AccessTokenVerifier } from './integrations/jwt'
import { createRequireAuth } from './middleware/auth'
import { AppError, createErrorHandler } from './middleware/errors'
import { createHttpLogger } from './middleware/httpLogger'
import { notFoundHandler } from './middleware/notFound'
import { requestIdMiddleware } from './middleware/requestId'
import { createAdminOperationsRouter } from './modules/admin/admin.router'
import { createBranchesRouter } from './modules/branches/branches.router'
import { createCardsAdminRouter, createCardsRouter } from './modules/cards/cards.router'
import { createCrmAdminRouter, createPublicLeadsRouter } from './modules/crm/crm.router'
import {
  createCatalogAdminRouter,
  createPublicAddonsRouter,
  createPublicPlansRouter,
  createPublicPromotionsRouter,
} from './modules/catalog/catalog.router'
import { createHealthRouter } from './modules/health/health.router'
import {
  createAuthRouter,
  createIdentityPublicRouter,
  createMembersSelfRouter,
} from './modules/identity/identity.router'
import { createMarketingLocationsRouter } from './modules/marketing-locations/marketing-locations.router'
import {
  createSubscriptionsAdminRouter,
  createSubscriptionsRouter,
} from './modules/memberships/memberships.router'
import {
  createAttendanceAdminRouter,
  createAttendanceSelfRouter,
  createReceptionRouter,
} from './modules/reception/reception.router'
import {
  createPtAdminRouter,
  createPtMemberAssignmentRouter,
  createPtReceptionRouter,
  createPtRouter,
} from './modules/pt/pt.router'
import {
  createTrainerPortalRouter,
  createTrainersAdminRouter,
  createTrainersPublicRouter,
} from './modules/trainers/trainers.router'
import {
  createPaymentsAdminRouter,
  createPaymentsRouter,
  createPaymentsWebhookRouter,
} from './modules/payments/payments.router'
import type { PaymentsRuntimeConfig } from './modules/payments/payments.service'
import { createStaffAdminRouter } from './modules/staff/staff.router'
import type { AuthContext } from './middleware/auth'

export type CreateAppOptions = {
  env: AppEnv
  prisma: PrismaClient
  logger?: Logger
  verifyToken?: AccessTokenVerifier
  supabaseAdmin?: SupabaseClient | null
  mountTestRoutes?: (router: Router, helpers: { requireAuth: express.RequestHandler }) => void
}

export function createApp(options: CreateAppOptions): Express {
  const { env, prisma } = options
  const logger = options.logger ?? createLogger(env.LOG_LEVEL)
  const isProduction = env.NODE_ENV === 'production'
  const allowedOrigins = new Set(env.CORS_ORIGINS)
  const verifyToken = options.verifyToken ?? createJwksTokenVerifier(env)
  const requireAuth = createRequireAuth({
    prisma,
    verifyToken,
    supabaseAdmin: options.supabaseAdmin,
  })

  const app = express()
  app.disable('x-powered-by')

  app.use(requestIdMiddleware)
  app.use(createHttpLogger(logger))
  app.use(helmet())

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) {
          callback(null, true)
          return
        }
        if (allowedOrigins.has(origin)) {
          callback(null, true)
          return
        }
        callback(new AppError(403, 'FORBIDDEN', 'Origin is not allowed by CORS policy.'))
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'Idempotency-Key', 'X-Request-Id', 'X-Checkout-Token'],
      exposedHeaders: ['X-Request-Id', 'Idempotency-Replayed'],
    }),
  )

  app.use(
    rateLimit({
      windowMs: env.RATE_LIMIT_WINDOW_MS,
      max: env.RATE_LIMIT_MAX,
      standardHeaders: 'draft-7',
      legacyHeaders: false,
      handler: (req, res) => {
        const payload: ApiErrorResponse = {
          error: {
            code: 'RATE_LIMITED',
            message: 'Too many requests. Please slow down and try again.',
            ...(req.requestId ? { requestId: req.requestId } : {}),
          },
        }
        res.status(429).json(payload)
      },
    }),
  )

  const paymentsConfig: PaymentsRuntimeConfig = {
    demoModeEnabled: env.PAYMENT_PROVIDER_DEFAULT === 'mock' && env.ALLOW_MOCK_PAYMENTS,
    webhookSigningSecret: env.WEBHOOK_SIGNING_SECRET ?? '',
    paymobHmacSecret: env.PAYMOB_HMAC_SECRET ?? '',
    kashierApiKey: env.KASHIER_API_KEY ?? '',
  }

  // Raw-body HMAC webhook endpoint MUST mount before express.json()
  app.use('/api/v1/payments/webhooks', createPaymentsWebhookRouter(prisma, paymentsConfig))

  app.use(express.json({ limit: '1mb' }))

  const resolveOptionalAuth = async (token: string): Promise<AuthContext | undefined> => {
    const fakeReq = { header: (name: string) => (name.toLowerCase() === 'authorization' ? `Bearer ${token}` : undefined) } as express.Request
    const fakeRes = {} as express.Response
    return new Promise((resolve) => {
      void requireAuth(fakeReq, fakeRes, (err?: unknown) => {
        resolve(err ? undefined : fakeReq.auth)
      })
    })
  }

  const apiV1 = Router()
  apiV1.use('/health', createHealthRouter(prisma))
  apiV1.use('/branches', createBranchesRouter(prisma))
  apiV1.use('/leads', createPublicLeadsRouter(prisma))
  apiV1.use('/marketing-locations', createMarketingLocationsRouter(prisma))
  apiV1.use('/membership-plans', createPublicPlansRouter(prisma))
  apiV1.use('/addons', createPublicAddonsRouter(prisma))
  apiV1.use('/promotions', createPublicPromotionsRouter(prisma))
  apiV1.use('/auth', createAuthRouter(prisma, requireAuth))
  apiV1.use('/identity', createIdentityPublicRouter(prisma))
  apiV1.use('/members', createMembersSelfRouter(prisma, requireAuth))
  apiV1.use('/members', createPtMemberAssignmentRouter(prisma, requireAuth))
  apiV1.use('/trainers', createTrainersPublicRouter(prisma))
  apiV1.use('/trainer', createTrainerPortalRouter(prisma, requireAuth))
  apiV1.use('/personal-training', createPtRouter(prisma, requireAuth))
  apiV1.use('/cards', createCardsRouter(prisma, requireAuth))
  apiV1.use('/reception', createReceptionRouter(prisma, requireAuth))
  apiV1.use('/reception', createPtReceptionRouter(prisma, requireAuth))
  apiV1.use('/attendance', createAttendanceSelfRouter(prisma, requireAuth))
  apiV1.use(
    '/subscriptions',
    createSubscriptionsRouter(prisma, requireAuth, {
      demoModeEnabled: paymentsConfig.demoModeEnabled,
      resolveOptionalAuth,
    }),
  )
  apiV1.use(
    '/payments',
    createPaymentsRouter(prisma, requireAuth, paymentsConfig, resolveOptionalAuth),
  )
  apiV1.use(
    '/admin',
    createStaffAdminRouter(prisma, requireAuth, options.supabaseAdmin, {
      invitationsEnabled: env.STAFF_INVITATIONS_ENABLED,
      publicAppUrl: env.PUBLIC_APP_URL,
      nodeEnv: env.NODE_ENV,
    }),
  )
  apiV1.use('/admin', createCatalogAdminRouter(prisma, requireAuth))
  apiV1.use('/admin', createSubscriptionsAdminRouter(prisma, requireAuth))
  apiV1.use('/admin', createPaymentsAdminRouter(prisma, requireAuth))
  apiV1.use('/admin', createCardsAdminRouter(prisma, requireAuth))
  apiV1.use('/admin', createAttendanceAdminRouter(prisma, requireAuth))
  apiV1.use('/admin', createTrainersAdminRouter(prisma, requireAuth))
  apiV1.use('/admin', createPtAdminRouter(prisma, requireAuth))
  apiV1.use('/admin', createCrmAdminRouter(prisma, requireAuth))
  apiV1.use('/admin', createAdminOperationsRouter(prisma, requireAuth))

  if (options.mountTestRoutes) {
    options.mountTestRoutes(apiV1, { requireAuth })
  }

  app.use('/api/v1', apiV1)

  app.use(notFoundHandler)
  app.use(createErrorHandler(logger, isProduction))

  return app
}
