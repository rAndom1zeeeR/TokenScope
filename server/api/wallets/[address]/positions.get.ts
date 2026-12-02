export default defineEventHandler(async (event) => {
	enforceRateLimit(event, { key: 'wallet-positions', limit: 60, windowMs: 60_000 })

	const wallet = readAddressParam(event)
	return await listWalletPositions(wallet, readPageQuery(event))
})
