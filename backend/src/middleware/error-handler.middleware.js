import { env } from '../config/env.js'
import { AppError } from '../errors/app-error.js'

/**
 * Global Express error handler. Keeps responses consistent and avoids leaking
 * stack traces or sensitive internal details in production.
 */
export function errorHandlerMiddleware(err, req, res, next) {
  if (res.headersSent) {
    return next(err)
  }

  if (err instanceof SyntaxError && err.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: {
        code: 'INVALID_JSON',
        message: 'Request body contains invalid JSON'
      }
    })
  }

  const isAppError = err instanceof AppError
  const statusCode = isAppError ? err.statusCode : 500
  const code = isAppError ? err.code : 'INTERNAL_ERROR'
  const message =
    isAppError || !env.isProduction
      ? err.message || 'An unexpected error occurred'
      : 'An unexpected error occurred'

  if (statusCode >= 500) {
    console.error(`[${req.method} ${req.originalUrl}] ${code}:`, err.message)
  }

  const body = {
    error: {
      code,
      message
    }
  }

  if (isAppError && err.details !== undefined) {
    body.error.details = err.details
  }

  if (!env.isProduction && err.stack && !isAppError) {
    body.error.stack = err.stack
  }

  return res.status(statusCode).json(body)
}
