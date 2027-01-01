/**
 * Operational application error with HTTP status and machine-readable code.
 */
export class AppError extends Error {
  /**
   * @param {string} message
   * @param {number} [statusCode=500]
   * @param {{ code?: string, details?: unknown }} [options]
   */
  constructor(message, statusCode = 500, options = {}) {
    super(message)
    this.name = 'AppError'
    this.statusCode = statusCode
    this.code = options.code ?? 'INTERNAL_ERROR'
    this.details = options.details
    this.isOperational = true
    Error.captureStackTrace?.(this, this.constructor)
  }

  static badRequest(message, details) {
    return new AppError(message, 400, { code: 'BAD_REQUEST', details })
  }

  static unauthorized(message = 'Authentication required') {
    return new AppError(message, 401, { code: 'UNAUTHORIZED' })
  }

  static forbidden(message = 'Access denied') {
    return new AppError(message, 403, { code: 'FORBIDDEN' })
  }

  static notFound(message = 'Resource not found') {
    return new AppError(message, 404, { code: 'NOT_FOUND' })
  }

  static conflict(message, details) {
    return new AppError(message, 409, { code: 'CONFLICT', details })
  }

  static badGateway(message = 'Upstream service error', details) {
    return new AppError(message, 502, { code: 'BAD_GATEWAY', details })
  }

  static gatewayTimeout(message = 'Upstream service timed out') {
    return new AppError(message, 504, { code: 'GATEWAY_TIMEOUT' })
  }

  static serviceUnavailable(message = 'Service temporarily unavailable') {
    return new AppError(message, 503, { code: 'SERVICE_UNAVAILABLE' })
  }
}
