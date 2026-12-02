export default defineEventHandler(async (event) => {
	enforceRateLimit(event, { key: 'token-transfers', limit: 60, windowMs: 60_000 })

	const token = readAddressParam(event)
	return await listTokenTransfers(token, readPageQuery(event))
})
