import type { WalletGraph } from '#shared/types/graph'

export default defineEventHandler(async (event): Promise<WalletGraph> => {
	enforceRateLimit(event, { key: 'token-graph', limit: 30, windowMs: 60_000 })

	const token = readAddressParam(event)
	return await getWalletGraph(token)
})
