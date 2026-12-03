import 'dotenv/config'
import app from './app'
import { pool } from './config/database'

const port = Number(process.env.PORT || 4000)
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be a valid TCP port.')
}

const server = app.listen(port, () => {
  console.info(`HMS API listening on port ${port}.`)
})

async function shutdown(signal: string): Promise<void> {
  console.info(`${signal} received; closing the server.`)
  server.close(async (error) => {
    if (error) {
      console.error('Failed to close HTTP server:', error)
      process.exitCode = 1
    }
    await pool.end()
  })
}

process.once('SIGINT', () => void shutdown('SIGINT'))
process.once('SIGTERM', () => void shutdown('SIGTERM'))