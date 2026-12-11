import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import type { Pool, PoolClient } from 'pg'

async function runMigrations() {
  let pool: Pool | undefined
  let client: PoolClient | undefined

  try {
    const database = await import('../config/database.js')
    pool = database.pool
    client = await database.pool.connect()
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        name TEXT PRIMARY KEY,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `)

    const migrationsDirectory = path.resolve(__dirname, '../database/migrations')
    const migrationFiles = (await readdir(migrationsDirectory))
      .filter((fileName) => fileName.endsWith('.sql'))
      .sort()

    if (migrationFiles.length === 0) {
      throw new Error(`No SQL migrations found in ${migrationsDirectory}.`)
    }

    for (const migrationName of migrationFiles) {
      const applied = await client.query(
        'SELECT 1 FROM schema_migrations WHERE name = $1',
        [migrationName],
      )
      if (applied.rowCount) continue

      const migrationSql = await readFile(path.join(migrationsDirectory, migrationName), 'utf8')
      await client.query('BEGIN')
      try {
        await client.query(migrationSql)
        await client.query('INSERT INTO schema_migrations (name) VALUES ($1)', [migrationName])
        await client.query('COMMIT')
        console.info(`Applied database migration: ${migrationName}`)
      } catch (error) {
        await client.query('ROLLBACK')
        throw new Error(`Failed to apply database migration ${migrationName}.`, { cause: error })
      }
    }

    console.info('Database migrations are up to date.')
  } finally {
    if (client) client.release()
    if (pool) await pool.end()
  }
}

runMigrations().catch((error: unknown) => {
  console.error('Database migration failed:', error)
  process.exitCode = 1
})
