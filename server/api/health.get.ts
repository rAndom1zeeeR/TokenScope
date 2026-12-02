import { sql } from 'drizzle-orm'
import { useDb } from '../db/client'
import { countStreams } from '../utils/live/hub'
import { getSwapWatcherStatus } from '../utils/live/swap-watcher'

type DatabaseStatus = 'ok' | 'unconfigured' | 'down'

export default defineEventHandler(async (event) => {
	const { databaseUrl, role } = useRuntimeConfig(event)

	let database: DatabaseStatus = 'unconfigured'
	if (databaseUrl) {
		try {
			await useDb(event).run(sql`select 1`)
			database = 'ok'
		} catch {
			database = 'down'
		}
	}

	const isHealthy = database !== 'down'
	setResponseStatus(event, isHealthy ? 200 : 503)
	return {
		status: isHealthy ? 'ok' : 'degraded',
		role,
		database,
		listener: getSwapWatcherStatus(),
		streams: countStreams(),
	}
})
