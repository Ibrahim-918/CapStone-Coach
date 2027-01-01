import { AppError } from '../errors/app-error.js'

export function notFoundMiddleware(req, _res, next) {
  next(AppError.notFound(`Route not found: ${req.method} ${req.originalUrl}`))
}
