#!/usr/bin/env node
/**
 * RALLY Fitness Club — Verified Database Migration Workflow
 *
 * Enforces safety, PostgreSQL 17 compatibility, RLS/least-privilege verification,
 * Git cleanliness, and post-deployment remote verification.
 *
 * Usage:
 *   node scripts/database/migrate-workflow.mjs check [--strict-git]
 *   node scripts/database/migrate-workflow.mjs local
 *   node scripts/database/migrate-workflow.mjs verify
 *   node scripts/database/migrate-workflow.mjs remote [--allow-destructive-approved]
 */

import { execSync, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'

const ROOT_DIR = path.resolve(import.meta.dirname, '..', '..')
const API_DIR = path.join(ROOT_DIR, 'apps', 'api')
const MIGRATIONS_DIR = path.join(API_DIR, 'prisma', 'migrations')
const SCHEMA_PATH = path.join(API_DIR, 'prisma', 'schema.prisma')

const require = createRequire(path.join(API_DIR, 'package.json'))
const dotenv = require('dotenv')
const pg = require('pg')

const DESTRUCTIVE_PATTERNS = [
  { name: 'DROP TABLE', regex: /\bDROP\s+TABLE\b/i },
  { name: 'DROP COLUMN', regex: /\bDROP\s+COLUMN\b/i },
  { name: 'TRUNCATE', regex: /\bTRUNCATE\b/i },
  { name: 'DELETE FROM', regex: /\bDELETE\s+FROM\b/i },
  { name: 'DISABLE ROW LEVEL SECURITY', regex: /\bDISABLE\s+ROW\s+LEVEL\s+SECURITY\b/i },
  { name: 'DROP POLICY', regex: /\bDROP\s+POLICY\b/i },
  {
    name: 'BROAD PRIVILEGE GRANT',
    regex: /\bGRANT\b[\s\S]{0,120}\bTO\s+(PUBLIC|anon|authenticated)\b/i,
  },
]

const PG17_INCOMPATIBLE_PATTERNS = [
  { name: 'PG 18 WITHOUT OVERLAPS', regex: /\bWITHOUT\s+OVERLAPS\b/i },
  { name: 'PG 18 uuidv7()', regex: /\buuidv7\s*\(/i },
]

function run(cmd, cwd = ROOT_DIR) {
  const res = spawnSync(cmd, {
    cwd,
    shell: true,
    stdio: 'inherit',
    env: process.env,
  })
  if (res.status !== 0) {
    throw new Error(`Command failed (${res.status}): ${cmd}`)
  }
}

function loadApiEnv() {
  const envPath = path.join(API_DIR, '.env')
  if (fs.existsSync(envPath)) {
    dotenv.config({ path: envPath, override: false })
  }
}

function cleanPgUrl(raw) {
  const u = new URL(raw)
  u.searchParams.delete('sslmode')
  return u.toString()
}

function getMigrationDirs() {
  if (!fs.existsSync(MIGRATIONS_DIR)) return []
  return fs
    .readdirSync(MIGRATIONS_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort()
}

function checkGitState({ strictGit }) {
  const branch = execSync('git branch --show-current', { cwd: ROOT_DIR, encoding: 'utf8' }).trim()
  if (strictGit && branch === 'main') {
    throw new Error('Refusing remote migration directly from main branch. Use an approved feature branch.')
  }

  const dirtyPrisma = execSync('git status --short -- apps/api/prisma', {
    cwd: ROOT_DIR,
    encoding: 'utf8',
  }).trim()

  if (strictGit && dirtyPrisma.length > 0) {
    throw new Error(
      `Uncommitted changes detected in apps/api/prisma:\n${dirtyPrisma}\nCommit verified migrations before remote deployment.`,
    )
  }

  return { branch, dirtyPrisma }
}

function scanMigrations({ allowDestructive }) {
  const dirs = getMigrationDirs()
  if (dirs.length === 0) {
    throw new Error('No Prisma migrations found.')
  }

  const findings = []
  for (const dir of dirs) {
    const sqlPath = path.join(MIGRATIONS_DIR, dir, 'migration.sql')
    if (!fs.existsSync(sqlPath)) {
      throw new Error(`Missing migration.sql in ${dir}`)
    }
    const rawSql = fs.readFileSync(sqlPath, 'utf8')
    const sql = rawSql.replace(/--.*$/gm, '')

    for (const pat of PG17_INCOMPATIBLE_PATTERNS) {
      if (pat.regex.test(sql)) {
        findings.push({ migration: dir, severity: 'BLOCKER', rule: pat.name })
      }
    }

    for (const pat of DESTRUCTIVE_PATTERNS) {
      if (pat.regex.test(sql) && !allowDestructive) {
        findings.push({ migration: dir, severity: 'APPROVAL_REQUIRED', rule: pat.name })
      }
    }
  }

  if (findings.length > 0) {
    const summary = findings.map((f) => `- [${f.severity}] ${f.migration}: ${f.rule}`).join('\n')
    throw new Error(`Migration safety gate failed:\n${summary}`)
  }

  return dirs
}

async function cmdCheck({ strictGit = false, allowDestructive = false } = {}) {
  const git = checkGitState({ strictGit })
  const dirs = scanMigrations({ allowDestructive })
  run(`pnpm --filter @rally/api exec prisma validate --schema="${SCHEMA_PATH}"`)
  console.log(
    JSON.stringify(
      {
        status: 'PASSED',
        command: 'check',
        branch: git.branch,
        migrationsCount: dirs.length,
        latestMigration: dirs[dirs.length - 1],
      },
      null,
      2,
    ),
  )
}

async function cmdLocal() {
  loadApiEnv()
  await cmdCheck({ strictGit: false, allowDestructive: false })
  run('pnpm --filter @rally/api prisma:generate')
  run('pnpm --filter @rally/api prisma:migrate:deploy')
  run('pnpm --filter @rally/api prisma:seed')
  run('pnpm --filter @rally/api prisma:seed')
  console.log('Local migration + idempotent seed completed.')
}

async function cmdVerify() {
  await cmdCheck({ strictGit: false, allowDestructive: false })
  run('pnpm typecheck')
  run('pnpm --filter @rally/api test')
  run('pnpm lint')
  run('pnpm build:api')
  run('pnpm build:web')
  console.log('Full local migration verification suite passed.')
}

async function cmdRemote({ allowDestructive = false } = {}) {
  loadApiEnv()
  const directUrl = process.env.DIRECT_URL?.trim()
  if (!directUrl) {
    throw new Error('DIRECT_URL is required for remote migration deployment.')
  }

  const parsedUrl = new URL(directUrl)
  if (parsedUrl.hostname === '127.0.0.1' || parsedUrl.hostname === 'localhost') {
    throw new Error(`Refusing db:migrate:remote against local host (${parsedUrl.hostname}).`)
  }

  const git = checkGitState({ strictGit: true })
  const localDirs = scanMigrations({ allowDestructive })
  run(`pnpm --filter @rally/api exec prisma validate --schema="${SCHEMA_PATH}"`)

  const pool = new pg.Pool({
    connectionString: cleanPgUrl(directUrl),
    ssl: { rejectUnauthorized: false },
  })

  try {
    const verRes = await pool.query('SELECT version()')
    const pgVersion = verRes.rows[0]?.version ?? 'unknown'

    const migRes = await pool.query(
      'SELECT migration_name, finished_at, rolled_back_at FROM public._prisma_migrations ORDER BY started_at',
    )
    const failed = migRes.rows.filter((r) => !r.finished_at && !r.rolled_back_at)
    if (failed.length > 0) {
      throw new Error(
        `Remote migration history has unfinished migrations: ${failed.map((f) => f.migration_name).join(', ')}`,
      )
    }

    const remoteNames = new Set(migRes.rows.map((r) => r.migration_name))
    const unexpectedRemote = [...remoteNames].filter((name) => !localDirs.includes(name))
    if (unexpectedRemote.length > 0) {
      throw new Error(`Remote has migrations absent from repo: ${unexpectedRemote.join(', ')}`)
    }

    const pending = localDirs.filter((name) => !remoteNames.has(name))
    console.log(
      JSON.stringify(
        {
          targetHost: parsedUrl.hostname,
          pgVersion: pgVersion.split(' on ')[0],
          branch: git.branch,
          appliedCount: remoteNames.size,
          pendingMigrations: pending,
        },
        null,
        2,
      ),
    )

    if (pending.length === 0) {
      console.log('Remote database is already up to date.')
      return
    }

    // Execute canonical Prisma migrate deploy
    run('pnpm --filter @rally/api prisma:migrate:deploy')

    // Independent post-deployment verification
    const postMigs = await pool.query(
      'SELECT migration_name, finished_at FROM public._prisma_migrations ORDER BY started_at',
    )
    const postTables = await pool.query(
      "SELECT tablename, rowsecurity FROM pg_tables WHERE schemaname='public' AND tablename != '_prisma_migrations' ORDER BY tablename",
    )
    const unprotected = postTables.rows.filter((t) => !t.rowsecurity).map((t) => t.tablename)
    if (unprotected.length > 0) {
      throw new Error(`Post-deploy verification failed: RLS disabled on ${unprotected.join(', ')}`)
    }

    const postPolicies = await pool.query(
      "SELECT count(*)::int AS total, count(*) FILTER (WHERE roles::text != '{rally_api_role}')::int AS non_rally FROM pg_policies WHERE schemaname='public'",
    )
    if (postPolicies.rows[0].non_rally > 0) {
      throw new Error('Post-deploy verification failed: found policies not scoped to rally_api_role.')
    }

    console.log(
      JSON.stringify(
        {
          status: 'REMOTE_DEPLOYED_AND_VERIFIED',
          appliedMigrations: postMigs.rows.length,
          tablesCount: postTables.rows.length,
          rlsEnabledCount: postTables.rows.length,
          policiesCount: postPolicies.rows[0].total,
        },
        null,
        2,
      ),
    )
  } finally {
    await pool.end()
  }
}

const args = process.argv.slice(2)
const subcommand = args[0] ?? 'check'
const strictGit = args.includes('--strict-git')
const allowDestructive = args.includes('--allow-destructive-approved')

try {
  if (subcommand === 'check') {
    await cmdCheck({ strictGit, allowDestructive })
  } else if (subcommand === 'local') {
    await cmdLocal()
  } else if (subcommand === 'verify') {
    await cmdVerify()
  } else if (subcommand === 'remote') {
    await cmdRemote({ allowDestructive })
  } else {
    console.error(`Unknown subcommand: ${subcommand}`)
    process.exit(1)
  }
} catch (err) {
  console.error(err instanceof Error ? err.message : String(err))
  process.exit(1)
}
