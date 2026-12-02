import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import { createClient } from '@libsql/client'
import { drizzle, type LibSQLDatabase } from 'drizzle-orm/libsql'
import * as schema from './schema'

export type Db = LibSQLDatabase<typeof schema>

const FILE_PREFIX = 'file:'

/**
 * Открывает файл SQLite. WAL даёт читать, пока worker пишет; busy_timeout ждёт блокировку записи
 * вместо SQLITE_BUSY. libsql выполняет запросы клиента по очереди, поэтому pragma уходят первыми.
 */
export const openSqlite = (url: string): Db => {
	if (!url.startsWith(FILE_PREFIX)) {
		throw new Error(
			'Только file: URL подключены. Postgres подготовлен в server/db/postgres, см. README',
		)
	}
	mkdirSync(dirname(url.slice(FILE_PREFIX.length)), { recursive: true })

	const client = createClient({ url })
	void client
		.executeMultiple('pragma journal_mode = wal; pragma busy_timeout = 5000;')
		.catch((error: unknown) => console.error('sqlite pragma failed', String(error)))
	return drizzle(client, { schema })
}
