# `@rally/api` — Reserved for Phase 02

This workspace package defines the boundary for the **Node.js + Express.js + TypeScript Modular Monolith** API (`apps/api`).

Per the approved Phase 01 scope, **no Express business endpoints, Prisma schemas, database connections, or auth flows are implemented yet**.

Phase 02 will add:
- Prisma ORM connected to Supabase PostgreSQL (`DIRECT_URL` migrations + `rally_api_role` runtime via PgBouncer).
- Default-deny RLS lockdown on all `public` schema tables for PostgREST.
- Express app factory, Zod env validation, Pino logging, Helmet, CORS, rate limiting, `Idempotency-Key` middleware, and `/api/v1/health`.
