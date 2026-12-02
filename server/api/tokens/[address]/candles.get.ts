import { desc, eq } from 'drizzle-orm'
import { useDb } from '../../../db/client'
import { swaps } from '../../../db/schema'
import type { CandleInterval, TokenCandles } from '#shared/types/chart'
import { buildCandles, buildTradeMarkers } from '../../../utils/chart/candles'

const INTERVAL_SECONDS: Record<CandleInterval, number> = { '1m': 60, '5m': 300, '1h': 3600 }
const SWAP_LIMIT = 5000
const MARKER_LIMIT = 50

export default defineEventHandler(async (event): Promise<TokenCandles> => {
	enforceRateLimit(event, { key: 'token-candles', limit: 60, windowMs: 60_000 })

	const token = readAddressParam(event)
	const interval = readChoice<CandleInterval>(event, 'interval', ['1m', '5m', '1h'], '5m')

	// Без децималов цену за токен не посчитать: лучше пустой график, чем неверный
	const decimals = await getTokenDecimals(token)
	if (decimals == null) return { candles: [], markers: [] }

	const rows = await useDb(event)
		.select({
			ts: swaps.ts,
			side: swaps.side,
			amountToken: swaps.amountToken,
			amountLamports: swaps.amountLamports,
		})
		.from(swaps)
		.where(eq(swaps.token, token))
		.orderBy(desc(swaps.slot), desc(swaps.signature))
		.limit(SWAP_LIMIT)

	return {
		candles: buildCandles(rows, decimals, INTERVAL_SECONDS[interval]),
		markers: buildTradeMarkers(rows.slice(0, MARKER_LIMIT)),
	}
})
