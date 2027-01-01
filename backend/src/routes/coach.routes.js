import { Router } from 'express'
import { createUserSupabaseClient, supabase } from '../services/supabase/supabase.client.js'
import { checkAiHealth } from '../services/ai-client/ai.client.js'

// The database is required. A FastAPI outage should leave student and supervisor work available.
export async function databaseReady(client = supabase) {
  try {
    const { data, error } = await client.rpc('coach_ready').abortSignal(AbortSignal.timeout(4500))
    return !error && data === true
  } catch {
    return false
  }
}

export function createCoachRouter({ db = supabase, userClient = createUserSupabaseClient, ai = checkAiHealth } = {}) {
  const router = Router()
  router.get('/health/ready', async (_req, res) => {
    const [ready, aiState] = await Promise.all([databaseReady(db), ai().catch(() => ({ reachable: false }))])
    res.set('Cache-Control', 'no-store').status(ready ? 200 : 503).json({
      status: !ready ? 'unavailable' : aiState.reachable ? 'ok' : 'degraded',
      service: 'Capstone Coach API',
      checks: { supabase: { ready }, aiService: { reachable: !!aiState.reachable } }
    })
  })

  async function authenticate(req, res, next) {
    res.set('Cache-Control', 'no-store')
    const token = req.headers.authorization?.match(/^Bearer ([^\s]+)$/i)?.[1]
    const unauthorized = () => res.status(401).json({ error: { code: 'AUTH_REQUIRED', message: 'Sign in again' } })
    if (!token) return unauthorized()
    const client = userClient(token)
    let result
    try { result = await client.auth.getUser(token) }
    catch { return res.status(503).json({ error: { code: 'AUTH_UNAVAILABLE' } }) }
    if (result.error && (!result.error.status || result.error.status >= 500)) {
      return res.status(503).json({ error: { code: 'AUTH_UNAVAILABLE' } })
    }
    if (result.error || !result.data?.user?.id) return unauthorized()
    res.locals.coach = { client, id: result.data.user.id }
    next()
  }

  const send = (res, { data, error }, success = 200) => {
    if (!error) return res.status(success).json({ data })
    const status = ({ '42501': 403, '23505': 409, '23514': 400, '23502': 400,
      '23503': 409, '22P02': 400, P0001: 409, PGRST116: 404 })[error.code] || 503
    res.status(status).json({ error: { code: status === 503 ? 'DATABASE_UNAVAILABLE' : 'REQUEST_REJECTED' } })
  }
  router.get('/me', authenticate, async (_req,res) => {
    const { client, id } = res.locals.coach
    send(res, await client.from('profiles').select('id,full_name,role,registration_no,department_id')
      .eq('id',id).abortSignal(AbortSignal.timeout(6000)).single())
  })
  router.get('/projects', authenticate, async (_req,res) => {
    send(res, await res.locals.coach.client.from('projects')
      .select('id,title,abstract,domain,status,supervisor_id,created_at').order('created_at',{ ascending: false })
      .abortSignal(AbortSignal.timeout(6000)))
  })
  router.post('/projects', authenticate, async (req,res) => {
    const { title, abstract = '' } = req.body ?? {}
    if (typeof title !== 'string' || !title.trim() || title.trim().length > 200 ||
        typeof abstract !== 'string' || abstract.length > 10000) {
      return res.status(400).json({ error: { code: 'INVALID_PROJECT' } })
    }
    send(res, await res.locals.coach.client.rpc('coach_create_project',
      { p_title: title.trim(), p_abstract: abstract.trim() }).abortSignal(AbortSignal.timeout(6000)), 201)
  })
  return router
}
export default createCoachRouter()
