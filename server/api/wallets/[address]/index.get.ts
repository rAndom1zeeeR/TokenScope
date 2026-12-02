export default defineEventHandler(async (event) => {
	enforceRateLimit(event, { key: 'wallet-summary', limit: 60, windowMs: 60_000 })

	return await getWalletSummary(readAddressParam(event))
})
