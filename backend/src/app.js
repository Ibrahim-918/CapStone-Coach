import express from 'express'
import cors from 'cors'
import { env } from './config/env.js'
import { AppError } from './errors/app-error.js'
import { notFoundMiddleware } from './middleware/not-found.middleware.js'
import { errorHandlerMiddleware } from './middleware/error-handler.middleware.js'
import apiRouter from './routes/index.js'

const app = express()

app.disable('x-powered-by')

// Basic security headers
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('X-Frame-Options', 'DENY')
  res.setHeader('Referrer-Policy', 'no-referrer')
  next()
})

// CORS — supports single or comma-separated origins in FRONTEND_ORIGIN
// Requests with no Origin header (mobile apps, curl, server-to-server) are allowed.
const allowedOrigins = new Set(env.corsOrigins)
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.has(origin.replace(/\/+$/, ''))) {
        return callback(null, true)
      }
      return callback(AppError.forbidden(`Origin not allowed by CORS: ${origin}`))
    },
    credentials: true
  })
)

app.use(express.json({ limit: '1mb' }))
app.use(express.urlencoded({ extended: false, limit: '1mb' }))

// API routes
app.use('/api', apiRouter)

// 404 & global error handling
app.use(notFoundMiddleware)
app.use(errorHandlerMiddleware)

export default app
