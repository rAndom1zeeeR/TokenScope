import { desc, eq } from 'drizzle-orm'
import { useDb } from '../../../db/client'
import { pnlPoints } from '../../../db/schema'
import type { PnlPoint } from '#shared/types/chart'
import { buildWalletPnlSeries } from '../../../utils/chart/wallet-pnl'

const POINT_LIMIT = 5000

export default defineEventHandler(async (event): Promise<PnlPoint[]> => {
	enforceRateLimit(event, { key: 'wallet-pnl', limit: 60, windowMs: 60_000 })

	const wallet = readAddressParam(event)
	const rows = await useDb(event)
		.select({
			token: pnlPoints.token,
			ts: pnlPoints.ts,
			realizedLamports: pnlPoints.realizedLamports,
			unrealizedLamports: pnlPoints.unrealizedLamports,
		})
		.from(pnlPoints)
		.where(eq(pnlPoints.wallet, wallet))
		.orderBy(desc(pnlPoints.ts))
		.limit(POINT_LIMIT)

	return buildWalletPnlSeries(rows)
})
