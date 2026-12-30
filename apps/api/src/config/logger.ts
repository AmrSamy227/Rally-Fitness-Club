import pino, { type Logger } from 'pino'

export function createLogger(level: string = 'info'): Logger {
  return pino({
    level,
    base: { service: 'rally-api' },
    redact: {
      paths: [
        'req.headers.authorization',
        'req.headers.cookie',
        'res.headers["set-cookie"]',
        '*.password',
        '*.token',
        '*.accessToken',
        '*.refreshToken',
        '*.secret',
        '*.secretKey',
        '*.serviceRoleKey',
        '*.databaseUrl',
        '*.DATABASE_URL',
        '*.DIRECT_URL',
        '*.SUPABASE_SECRET_KEY',
        '*.SUPABASE_SERVICE_ROLE_KEY',
        '*.credentialToken',
        '*.apiKey',
      ],
      censor: '[REDACTED]',
    },
    timestamp: pino.stdTimeFunctions.isoTime,
  })
}
