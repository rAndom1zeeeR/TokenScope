import { migrate } from 'drizzle-orm/libsql/migrator'
import { resolve } from 'node:path'
import { useDb } from './client'

const DEFAULT_MIGRATIONS_DIR = resolve(process.cwd(), 'server/db/migrations/sqlite')

/** Применяет миграции из git. Повторный запуск на готовой базе ничего не меняет. */
export const runMigrations = async () => {
	const migrationsFolder = process.env.NUXT_MIGRATIONS_DIR || DEFAULT_MIGRATIONS_DIR
	await migrate(useDb(), { migrationsFolder })
}
