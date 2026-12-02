import { sql } from 'drizzle-orm'
import { useDb } from '../db/client'
import { countStreams } from '../utils/live/hub'
import { getSwapListenerStatus } from '../utils/live/swap-listener'

type DatabaseStatus = 'ok' | 'unconfigured' | 'down'

export default defineEventHandler(async (event) => {
	const { databaseUrl, role } = useRuntimeConfig(event)

	let database: DatabaseStatus = 'unconfigured'
	if (databaseUrl) {
		try {
			await useDb(event).execute(sql`select 1`)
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
		listener: getSwapListenerStatus(),
		streams: countStreams(),
	}
})
