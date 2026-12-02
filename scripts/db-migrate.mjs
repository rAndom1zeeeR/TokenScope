import { mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { createClient } from '@libsql/client'
import { drizzle } from 'drizzle-orm/libsql'
import { migrate } from 'drizzle-orm/libsql/migrator'

const url = process.env.NUXT_DATABASE_URL || 'file:./data/tokenscope.db'
const migrationsFolder = resolve(process.env.NUXT_MIGRATIONS_DIR || 'server/db/migrations/sqlite')

if (!url.startsWith('file:')) {
	throw new Error('db-migrate: поддерживается только file: URL, см. server/db/sqlite.ts')
}

mkdirSync(dirname(url.slice('file:'.length)), { recursive: true })
const client = createClient({ url })
await client.executeMultiple('pragma journal_mode = wal; pragma busy_timeout = 5000;')
await migrate(drizzle(client), { migrationsFolder })
client.close()
console.log(`migrated ${url}`)
