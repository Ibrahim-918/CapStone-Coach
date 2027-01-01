import { Router } from 'express'
import { env } from '../config/env.js'
import { checkAiHealth } from '../services/ai-client/ai.client.js'

const router = Router()

// Liveness check — preserves original response contract
router.get('/health', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'Capstone Coach API'
  })
})

// Readiness check — verifies config and optional AI service reachability
router.get('/health/ready', async (_req, res) => {
  const aiService = await checkAiHealth()
  const isReady = aiService.reachable

  res.status(200).json({
    status: isReady ? 'ok' : 'degraded',
    service: 'Capstone Coach API',
    environment: env.nodeEnv,
    checks: {
      supabase: {
        configured: Boolean(env.supabaseUrl && env.supabasePublishableKey),
        adminKeyConfigured: Boolean(env.supabaseSecretKey)
      },
      aiService
    }
  })
})

export default router
