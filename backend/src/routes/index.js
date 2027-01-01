import { Router } from 'express'
import healthRoutes from './health.routes.js'

const apiRouter = Router()

apiRouter.use(healthRoutes)

// Mount feature module routers here as they are implemented, e.g.:
// apiRouter.use('/auth', authRoutes)
// apiRouter.use('/projects', projectRoutes)

export default apiRouter
