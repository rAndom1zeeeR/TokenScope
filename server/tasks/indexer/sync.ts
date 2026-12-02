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
				results.push(await syncToken(mint))
			} catch (error) {
				console.error(`indexer:sync ${mint} failed`, error)
				results.push({ token: mint, error: error instanceof Error ? error.message : String(error) })
			}
		}
		return { result: results }
	},
})
