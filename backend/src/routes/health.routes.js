import { Router } from 'express'
import coachRouter from './coach.routes.js'

const router = Router()
router.get('/health', (_req,res) => {
  res.status(200).json({ status: 'ok', service: 'Capstone Coach API' })
})
router.use(coachRouter)
export default router
