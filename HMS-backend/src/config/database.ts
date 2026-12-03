import 'dotenv/config'
import { Pool, type PoolConfig } from 'pg'

function getPoolConfig(): PoolConfig {
  const connectionString = process.env.DATABASE_URL
  if (connectionString) {
    return {
      connectionString,
      max: 10,
      connectionTimeoutMillis: 5_000,
      idleTimeoutMillis: 30_000,
    }
  }

  const { PGHOST, PGUSER, PGDATABASE, PGPASSWORD, PGPORT } = process.env
  if (!PGHOST || !PGUSER || !PGDATABASE) {
    throw new Error('Configure DATABASE_URL or set PGHOST, PGUSER, and PGDATABASE before starting the backend.')
  }

  const port = PGPORT ? Number(PGPORT) : undefined
  if (PGPORT && (!Number.isInteger(port) || Number(port) < 1 || Number(port) > 65535)) {
    throw new Error('PGPORT must be a valid TCP port.')
  }

  return {
    host: PGHOST,
    port,
    user: PGUSER,
    password: PGPASSWORD,
    database: PGDATABASE,
    max: 10,
    connectionTimeoutMillis: 5_000,
    idleTimeoutMillis: 30_000,
  }
}

export const pool = new Pool(getPoolConfig())

pool.on('error', (error) => {
  console.error('Unexpected error from an idle PostgreSQL client:', error.message)
})
