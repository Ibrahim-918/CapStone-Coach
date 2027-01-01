import { env } from '../../config/env.js'
import { AppError } from '../../errors/app-error.js'

/**
 * Sends an HTTP request to the Python FastAPI AI microservice.
 * @param {string} path
 * @param {{ method?: string, body?: unknown, headers?: Record<string, string>, timeoutMs?: number }} [options]
 */
export async function aiRequest(path, options = {}) {
  const { method = 'GET', body, headers = {}, timeoutMs = env.aiServiceTimeoutMs } = options
  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  const url = `${env.aiServiceUrl}${normalizedPath}`

  const requestHeaders = {
    Accept: 'application/json',
    ...headers
  }

  if (env.aiServiceApiKey) {
    requestHeaders['X-API-Key'] = env.aiServiceApiKey
  }

  const fetchOptions = {
    method,
    headers: requestHeaders,
    signal: AbortSignal.timeout(timeoutMs)
  }

  if (body !== undefined) {
    requestHeaders['Content-Type'] = 'application/json'
    fetchOptions.body = JSON.stringify(body)
  }

  let response
  try {
    response = await fetch(url, fetchOptions)
  } catch (error) {
    if (error?.name === 'TimeoutError' || error?.name === 'AbortError') {
      throw AppError.gatewayTimeout('AI service request timed out')
    }

    throw AppError.badGateway('Unable to reach AI service')
  }

  const contentType = response.headers.get('content-type') ?? ''
  const payload = contentType.includes('application/json')
    ? await response.json()
    : await response.text()

  if (!response.ok) {
    const message =
      typeof payload === 'object' && payload !== null && 'detail' in payload
        ? String(payload.detail)
        : `AI service responded with status ${response.status}`

    throw new AppError(message, response.status >= 500 ? 502 : response.status, {
      code: 'AI_SERVICE_ERROR'
    })
  }

  return payload
}

/**
 * Checks connectivity to the FastAPI AI microservice without throwing.
 */
export async function checkAiHealth() {
  try {
    const data = await aiRequest('/api/health', { timeoutMs: 3000 })
    return {
      reachable: true,
      status: data?.status ?? 'ok'
    }
  } catch (error) {
    return {
      reachable: false,
      status: 'unreachable',
      reason: error instanceof AppError ? error.code : 'UNKNOWN_ERROR'
    }
  }
}
