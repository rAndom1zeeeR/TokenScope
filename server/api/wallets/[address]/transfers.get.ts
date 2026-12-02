export default defineEventHandler(async (event) => {
	enforceRateLimit(event, { key: 'wallet-transfers', limit: 60, windowMs: 60_000 })

	const wallet = readAddressParam(event)
	return await listWalletTransfers(wallet, readPageQuery(event))
})
