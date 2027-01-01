import { env } from './config/env.js'
import app from './app.js'

const server = app.listen(env.port, env.host, () => {
  console.log(`API ready at http://127.0.0.1:${env.port}/api/health`)
  if (env.allowLan) {
    console.log(`LAN access enabled (listening on ${env.host}:${env.port})`)
  }
  console.log(`Environment: ${env.nodeEnv} | Allowed CORS origins: ${env.corsOrigins.join(', ')}`)
})

server.on('error', (error) => {
  console.error(`Failed to start API server on ${env.host}:${env.port}:`, error.message)
  process.exit(1)
})

function shutdown(signal) {
  console.log(`\n${signal} received. Shutting down API server gracefully...`)
  server.close((error) => {
    if (error) {
      console.error('Error while closing server:', error.message)
      process.exit(1)
    }
    process.exit(0)
  })

  // Force exit if active connections do not close in time
  setTimeout(() => {
    console.error('Graceful shutdown timed out. Forcing exit.')
    process.exit(1)
  }, 10000).unref()
}

process.on('SIGINT', () => shutdown('SIGINT'))
process.on('SIGTERM', () => shutdown('SIGTERM'))
