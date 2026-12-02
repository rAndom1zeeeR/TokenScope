export default defineEventHandler(async (event) => {
	enforceRateLimit(event, { key: 'wallet-trades', limit: 60, windowMs: 60_000 })

	const wallet = readAddressParam(event)
	return await listWalletTrades(wallet, readPageQuery(event))
})
