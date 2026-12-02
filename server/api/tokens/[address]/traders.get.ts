import type { TraderSort } from '#shared/types/ledger'

const TRADER_SORTS: readonly TraderSort[] = ['volume', 'pnl', 'balance', 'trades']

export default defineEventHandler(async (event) => {
	enforceRateLimit(event, { key: 'token-traders', limit: 60, windowMs: 60_000 })

	const token = readAddressParam(event)
	const page = readPageQuery(event)
	const { sort, order } = readSort(event, TRADER_SORTS, 'volume')
	return await listTokenTraders(token, page, sort, order)
})
