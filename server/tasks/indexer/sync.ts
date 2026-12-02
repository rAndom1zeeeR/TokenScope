import { runTask } from 'nitropack/runtime'

export default defineTask({
	meta: {
		name: 'indexer:sync',
		description: 'Индексирует свопы и переводы минтов из NUXT_INDEXER_TOKENS',
	},
	async run() {
		const mints = useRuntimeConfig()
			.indexerTokens.split(',')
			.map((mint) => mint.trim())
			.filter(Boolean)

		const results = []
		for (const mint of mints) {
			try {
				const result = await syncToken(mint)
				if (result.wallets.length > 0) {
					await runTask('pnl:recompute', { payload: { token: mint, wallets: result.wallets } })
				}
				results.push(result)
			} catch (error) {
				console.error(`indexer:sync ${mint} failed`, describeError(error))
				results.push({ token: mint, error: error instanceof Error ? error.message : String(error) })
			}
		}
		return { result: results }
	},
})
