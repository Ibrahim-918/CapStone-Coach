import { z } from 'zod'

const emptyToUndefined = (value) =>
  typeof value === 'string' && value.trim() === '' ? undefined : value

const httpUrlSchema = z.url().refine(
  (value) => value.startsWith('http://') || value.startsWith('https://'),
  'Must start with http:// or https://'
)

const corsOriginsSchema = z
  .string()
  .default('http://localhost:5173')
  .transform((raw) =>
    raw
      .split(',')
      .map((origin) => origin.trim().replace(/\/+$/, ''))
      .filter(Boolean)
  )
  .superRefine((origins, ctx) => {
    if (origins.length === 0) {
      ctx.addIssue({
        code: 'custom',
        message: 'Must contain at least one valid origin URL'
      })
      return
    }

    for (const origin of origins) {
      const result = httpUrlSchema.safeParse(origin)
      if (!result.success) {
        ctx.addIssue({
          code: 'custom',
          message: `Invalid origin URL: ${origin}`
        })
      }
    }
  })

const booleanFlagSchema = z
  .enum(['0', '1', 'true', 'false'])
  .default('0')
  .transform((value) => value === '1' || value === 'true')

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  ALLOW_LAN: z.preprocess(emptyToUndefined, booleanFlagSchema),
  FRONTEND_ORIGIN: z.preprocess(emptyToUndefined, corsOriginsSchema),
  AI_SERVICE_URL: z.preprocess(
    emptyToUndefined,
    httpUrlSchema.default('http://127.0.0.1:8000').transform((url) => url.replace(/\/+$/, ''))
  ),
  AI_SERVICE_TIMEOUT_MS: z.preprocess(
    emptyToUndefined,
    z.coerce.number().int().min(1000).max(120000).default(15000)
  ),
  AI_SERVICE_API_KEY: z.preprocess(emptyToUndefined, z.string().min(1).optional()),
  SUPABASE_URL: httpUrlSchema.transform((url) => url.replace(/\/+$/, '')),
  SUPABASE_PUBLISHABLE_KEY: z.string().trim().min(1, 'SUPABASE_PUBLISHABLE_KEY is required'),
  SUPABASE_SECRET_KEY: z.preprocess(emptyToUndefined, z.string().trim().min(1).optional())
})

/**
 * Validates raw environment variables without logging secret values.
 * @param {NodeJS.ProcessEnv} rawEnv
 */
export function parseEnv(rawEnv = process.env) {
  const parsed = envSchema.safeParse(rawEnv)

  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `  - ${issue.path.join('.') || 'ENV'}: ${issue.message}`)
      .join('\n')

    throw new Error(`Invalid backend environment configuration:\n${details}`)
  }

  const data = parsed.data
  const host = data.ALLOW_LAN ? '0.0.0.0' : '127.0.0.1'

  return Object.freeze({
    nodeEnv: data.NODE_ENV,
    isProduction: data.NODE_ENV === 'production',
    port: data.PORT,
    allowLan: data.ALLOW_LAN,
    host,
    corsOrigins: Object.freeze(data.FRONTEND_ORIGIN),
    aiServiceUrl: data.AI_SERVICE_URL,
    aiServiceTimeoutMs: data.AI_SERVICE_TIMEOUT_MS,
    aiServiceApiKey: data.AI_SERVICE_API_KEY,
    supabaseUrl: data.SUPABASE_URL,
    supabasePublishableKey: data.SUPABASE_PUBLISHABLE_KEY,
    supabaseSecretKey: data.SUPABASE_SECRET_KEY
  })
}

export const env = parseEnv(process.env)
