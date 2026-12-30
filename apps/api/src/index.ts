import { startServer } from './server'

export { createApp } from './app'
export { loadEnv } from './config/env'

// Only auto-start when executed directly as entrypoint
const isDirectRun =
  typeof process !== 'undefined' &&
  Array.isArray(process.argv) &&
  process.argv[1] !== undefined &&
  /(?:index|server)\.(?:ts|js|mjs)$/.test(process.argv[1])

if (isDirectRun) {
  startServer()
}
