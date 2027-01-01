import { createClient } from '@supabase/supabase-js'
import { env } from '../../config/env.js'
import { AppError } from '../../errors/app-error.js'

const SERVER_AUTH_OPTIONS = Object.freeze({
  autoRefreshToken: false,
  persistSession: false,
  detectSessionInUrl: false
})

/**
 * Shared Supabase client using the publishable key (subject to RLS).
 */
export const supabase = createClient(env.supabaseUrl, env.supabasePublishableKey, {
  auth: SERVER_AUTH_OPTIONS
})

/**
 * Creates a request-scoped Supabase client acting as the authenticated user
 * so PostgreSQL Row-Level Security (RLS) policies are enforced.
 * @param {string} accessToken
 */
export function createUserSupabaseClient(accessToken) {
  if (!accessToken || typeof accessToken !== 'string') {
    throw AppError.unauthorized('Missing bearer access token')
  }

  return createClient(env.supabaseUrl, env.supabasePublishableKey, {
    auth: SERVER_AUTH_OPTIONS,
    global: {
      headers: {
        Authorization: `Bearer ${accessToken}`
      }
    }
  })
}

let cachedAdminClient = null

/**
 * Lazily returns a privileged Supabase client using SUPABASE_SECRET_KEY.
 * Use strictly for trusted server-side operations.
 */
export function getSupabaseAdminClient() {
  if (!env.supabaseSecretKey) {
    throw AppError.serviceUnavailable(
      'SUPABASE_SECRET_KEY is not configured for privileged operations'
    )
  }

  if (!cachedAdminClient) {
    cachedAdminClient = createClient(env.supabaseUrl, env.supabaseSecretKey, {
      auth: SERVER_AUTH_OPTIONS
    })
  }

  return cachedAdminClient
}
