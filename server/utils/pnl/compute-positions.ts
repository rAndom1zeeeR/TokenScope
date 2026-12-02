/**
 * Чистая функция: без Nitro и без базы. Метод — средняя стоимость (average cost).
 * Все суммы в минимальных единицах токена и лампортах, `bigint`, без округления во float.
 */

export interface PnlSwap {
	signature: string
	slot: number
	ts: Date
	wallet: string
	side: 'buy' | 'sell'
	amountToken: bigint
	amountLamports: bigint
}

export interface PnlTransfer {
	signature: string
	ordinal: number
	slot: number
	ts: Date
	fromWallet: string
	toWallet: string
	amountToken: bigint
}

/** Цена последней сделки токена: лампорты за `amountToken` единиц. */
export interface PriceReference {
	amountToken: bigint
	amountLamports: bigint
}

export interface TraderPosition {
	wallet: string
	balanceToken: bigint
	costBasisLamports: bigint
	realizedLamports: bigint
	unrealizedLamports: bigint
	volumeLamports: bigint
	tradeCount: number
	lastTs: Date
}

export interface PositionPnlPoint {
	wallet: string
	signature: string
	slot: number
	ts: Date
	balanceToken: bigint
	realizedLamports: bigint
	unrealizedLamports: bigint
}

export interface PositionsResult {
	positions: TraderPosition[]
	points: PositionPnlPoint[]
}

type EventKind = 'buy' | 'sell' | 'in' | 'out'

interface LedgerEvent {
	kind: EventKind
	wallet: string
	signature: string
	slot: number
	ts: Date
	ordinal: number
	amountToken: bigint
	amountLamports: bigint
}

interface Ledger {
	wallet: string
	balanceToken: bigint
	costBasisLamports: bigint
	realizedLamports: bigint
	volumeLamports: bigint
	tradeCount: number
	lastTs: Date
}

const KIND_ORDER: Record<EventKind, number> = { in: 0, out: 1, buy: 2, sell: 3 }

const compareText = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0)

/**
 * Порядок: слот, затем подпись, затем тип события. Строки внутри одного слота
 * приходят в любом порядке, а результат от входного порядка не зависит.
 * Перестановка по слотам меняет результат, потому что это другая история сделок.
 */
const compareEvents = (a: LedgerEvent, b: LedgerEvent) =>
	a.slot - b.slot ||
	compareText(a.signature, b.signature) ||
	KIND_ORDER[a.kind] - KIND_ORDER[b.kind] ||
	a.ordinal - b.ordinal

const toEvents = (swaps: PnlSwap[], transfers: PnlTransfer[]): LedgerEvent[] => {
	const swapEvents: LedgerEvent[] = swaps.map((swap) => ({
		kind: swap.side,
		wallet: swap.wallet,
		signature: swap.signature,
		slot: swap.slot,
		ts: swap.ts,
		ordinal: 0,
		amountToken: swap.amountToken,
		amountLamports: swap.amountLamports,
	}))

	const transferEvents = transfers.flatMap((transfer) => {
		if (transfer.fromWallet === transfer.toWallet) return []
		const base = {
			signature: transfer.signature,
			slot: transfer.slot,
			ts: transfer.ts,
			ordinal: transfer.ordinal,
			amountToken: transfer.amountToken,
			amountLamports: 0n,
		}
		return [
			{ ...base, kind: 'out' as const, wallet: transfer.fromWallet },
			{ ...base, kind: 'in' as const, wallet: transfer.toWallet },
		]
	})

	return [...swapEvents, ...transferEvents].sort(compareEvents)
}

/** Покупка: стоимость уходит в базу позиции. Входящий перевод: баланс растёт, стоимость 0. */
const applyIn = (ledger: Ledger, event: LedgerEvent) => {
	ledger.balanceToken += event.amountToken
}

const applyBuy = (ledger: Ledger, event: LedgerEvent) => {
	ledger.balanceToken += event.amountToken
	ledger.costBasisLamports += event.amountLamports
	ledger.volumeLamports += event.amountLamports
	ledger.tradeCount += 1
}

/**
 * Исходящий перевод и продажа снимают долю базы пропорционально проданному количеству.
 * Токены сверх учтённого баланса (пришли до начала индексации) считаются полученными без затрат.
 */
const removeProportionalCost = (ledger: Ledger, amountToken: bigint) => {
	const removed = amountToken < ledger.balanceToken ? amountToken : ledger.balanceToken
	const costRemoved =
		ledger.balanceToken > 0n ? (ledger.costBasisLamports * removed) / ledger.balanceToken : 0n

	ledger.balanceToken -= removed
	ledger.costBasisLamports -= costRemoved
	return { removed, costRemoved }
}

const applyOut = (ledger: Ledger, event: LedgerEvent) => {
	removeProportionalCost(ledger, event.amountToken)
}

const applySell = (ledger: Ledger, event: LedgerEvent) => {
	const proceeds = event.amountLamports
	const { removed, costRemoved } = removeProportionalCost(ledger, event.amountToken)

	const trackedProceeds = event.amountToken > 0n ? (proceeds * removed) / event.amountToken : 0n
	const untrackedProceeds = proceeds - trackedProceeds

	ledger.realizedLamports += trackedProceeds - costRemoved + untrackedProceeds
	ledger.volumeLamports += proceeds
	ledger.tradeCount += 1
}

const applyEvent = (ledger: Ledger, event: LedgerEvent) => {
	switch (event.kind) {
		case 'in':
			applyIn(ledger, event)
			break
		case 'out':
			applyOut(ledger, event)
			break
		case 'buy':
			applyBuy(ledger, event)
			break
		case 'sell':
			applySell(ledger, event)
			break
	}
	ledger.lastTs = event.ts
}

const unrealizedAt = (ledger: Ledger, price: PriceReference | null) => {
	if (!price || price.amountToken === 0n) return 0n
	const marketValue = (ledger.balanceToken * price.amountLamports) / price.amountToken
	return marketValue - ledger.costBasisLamports
}

/**
 * Позиции кошельков и точки PnL. Точка пишется на каждой сделке кошелька,
 * нереализованный результат в ней считается по цене этой же сделки.
 * `latestPrice` — цена последней сделки токена. Без неё берётся последний своп из входа.
 */
export const computePositions = (
	swaps: PnlSwap[],
	transfers: PnlTransfer[],
	options: { latestPrice?: PriceReference | null } = {},
): PositionsResult => {
	const events = toEvents(swaps, transfers)
	const ledgers = new Map<string, Ledger>()
	const points: PositionPnlPoint[] = []

	for (const event of events) {
		let ledger = ledgers.get(event.wallet)
		if (!ledger) {
			ledger = {
				wallet: event.wallet,
				balanceToken: 0n,
				costBasisLamports: 0n,
				realizedLamports: 0n,
				volumeLamports: 0n,
				tradeCount: 0,
				lastTs: event.ts,
			}
			ledgers.set(event.wallet, ledger)
		}

		applyEvent(ledger, event)

		if (event.kind === 'buy' || event.kind === 'sell') {
			points.push({
				wallet: event.wallet,
				signature: event.signature,
				slot: event.slot,
				ts: event.ts,
				balanceToken: ledger.balanceToken,
				realizedLamports: ledger.realizedLamports,
				unrealizedLamports: unrealizedAt(ledger, {
					amountToken: event.amountToken,
					amountLamports: event.amountLamports,
				}),
			})
		}
	}

	const latestPrice =
		options.latestPrice !== undefined ? options.latestPrice : latestSwapPrice(swaps)

	const positions = [...ledgers.values()].map((ledger) => ({
		wallet: ledger.wallet,
		balanceToken: ledger.balanceToken,
		costBasisLamports: ledger.costBasisLamports,
		realizedLamports: ledger.realizedLamports,
		unrealizedLamports: unrealizedAt(ledger, latestPrice),
		volumeLamports: ledger.volumeLamports,
		tradeCount: ledger.tradeCount,
		lastTs: ledger.lastTs,
	}))

	return { positions, points }
}

/** Последний своп по порядку `compareEvents`: слот, затем подпись. */
export const latestSwapPrice = (swaps: PnlSwap[]): PriceReference | null => {
	const latest = swaps
		.map((swap) => ({ ...swap, kind: swap.side, ordinal: 0 }))
		.sort(compareEvents)
		.at(-1)
	return latest ? { amountToken: latest.amountToken, amountLamports: latest.amountLamports } : null
}
