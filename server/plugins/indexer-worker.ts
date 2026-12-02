import { runTask } from 'nitropack/runtime'
import { runMigrations } from '../db/migrate'

const SYNC_INTERVAL_MS = 60_000

export default defineNitroPlugin(async () => {
	if (useRuntimeConfig().role !== 'worker') return

	await runMigrations()

	let isRunning = false
	const tick = async () => {
		if (isRunning) return
		isRunning = true
		try {
			await runTask('indexer:sync')
		} catch (error) {
			console.error('indexer tick failed', describeError(error))
		} finally {
			isRunning = false
		}
	}

	void tick()
	setInterval(tick, SYNC_INTERVAL_MS)
})
