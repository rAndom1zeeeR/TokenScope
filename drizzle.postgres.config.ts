import { defineConfig } from 'drizzle-kit'

// Postgres не подключён к рантайму: конфиг нужен, чтобы миграции и схема не разъезжались.
export default defineConfig({
	dialect: 'postgresql',
	schema: './server/db/postgres/schema.ts',
	out: './server/db/postgres/migrations',
	dbCredentials: {
		url: process.env.NUXT_POSTGRES_URL ?? '',
	},
})
