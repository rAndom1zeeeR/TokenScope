import { describe, expect, it } from 'vitest'
import {
	computePositions,
	type PnlSwap,
	type PnlTransfer,
} from '../../server/utils/pnl/compute-positions'

const WALLET = 'WalletA'
const OTHER = 'WalletB'
const at = (slot: number) => new Date(slot * 1000)

const swap = (
	wallet: string,
	side: 'buy' | 'sell',
	slot: number,
	amountToken: bigint,
	amountLamports: bigint,
	signature = `sig-${wallet}-${side}-${slot}`,
): PnlSwap => ({ signature, slot, ts: at(slot), wallet, side, amountToken, amountLamports })

const transfer = (from: string, to: string, slot: number, amountToken: bigint): PnlTransfer => ({
	signature: `transfer-${from}-${to}-${slot}`,
	ordinal: 0,
	slot,
	ts: at(slot),
	fromWallet: from,
	toWallet: to,
	amountToken,
})

const only = (wallet: string, swaps: PnlSwap[], transfers: PnlTransfer[] = []) => {
	const { positions, points } = computePositions(swaps, transfers)
	const position = positions.find((item) => item.wallet === wallet)
	if (!position) throw new Error(`no position for ${wallet}`)
	return { position, points: points.filter((point) => point.wallet === wallet) }
}

describe('computePositions: средняя стоимость', () => {
	it('покупка и продажа с прибылью: реализованный PnL положительный, позиция закрыта', () => {
		const { position, points } = only(WALLET, [
			swap(WALLET, 'buy', 1, 1000n, 1000n),
			swap(WALLET, 'sell', 2, 1000n, 1500n),
		])

		expect(position).toMatchObject({
			balanceToken: 0n,
			costBasisLamports: 0n,
			realizedLamports: 500n,
			unrealizedLamports: 0n,
			volumeLamports: 2500n,
			tradeCount: 2,
		})
		expect(points.map((point) => point.realizedLamports)).toEqual([0n, 500n])
	})

	it('продажа в убыток даёт отрицательный реализованный PnL', () => {
		const { position } = only(WALLET, [
			swap(WALLET, 'buy', 1, 1000n, 1000n),
			swap(WALLET, 'sell', 2, 1000n, 600n),
		])

		expect(position.realizedLamports).toBe(-400n)
		expect(position.balanceToken).toBe(0n)
	})

	it('частичная продажа списывает базу по средней цене, а не по FIFO', () => {
		const { position } = only(WALLET, [
			swap(WALLET, 'buy', 1, 1000n, 1000n),
			swap(WALLET, 'buy', 2, 1000n, 3000n),
			swap(WALLET, 'sell', 3, 1000n, 3000n),
		])

		// Средняя цена 2 на токен: списано 2000, реализовано 3000 − 2000 = 1000.
		// FIFO списал бы 1000 и дал 2000, поэтому 1000 здесь — отличительный признак метода.
		expect(position).toMatchObject({
			balanceToken: 1000n,
			costBasisLamports: 2000n,
			realizedLamports: 1000n,
		})
	})

	it('токены, полученные переводом, продаются без затрат: вся выручка — прибыль', () => {
		const { position } = only(
			WALLET,
			[swap(WALLET, 'sell', 2, 500n, 800n)],
			[transfer(OTHER, WALLET, 1, 500n)],
		)

		expect(position).toMatchObject({
			balanceToken: 0n,
			costBasisLamports: 0n,
			realizedLamports: 800n,
		})
	})

	it('исходящий перевод уменьшает базу пропорционально и не даёт реализованного PnL', () => {
		const { position } = only(
			WALLET,
			[swap(WALLET, 'buy', 1, 1000n, 1000n)],
			[transfer(WALLET, OTHER, 2, 400n)],
		)

		expect(position).toMatchObject({
			balanceToken: 600n,
			costBasisLamports: 600n,
			realizedLamports: 0n,
		})
	})
})

describe('computePositions: порядок событий', () => {
	it('перестановка входных строк внутри одного слота не меняет результат', () => {
		const buy = swap(WALLET, 'buy', 5, 1000n, 1000n, 'aaa')
		const sell = swap(WALLET, 'sell', 5, 1000n, 1500n, 'bbb')

		const forward = computePositions([buy, sell], [])
		const reversed = computePositions([sell, buy], [])

		expect(reversed).toEqual(forward)
		expect(forward.positions[0]?.realizedLamports).toBe(500n)
	})

	it('перестановка по времени меняет результат: продажа до покупки уходит в необлагаемый остаток', () => {
		const orderedBuyFirst = computePositions(
			[swap(WALLET, 'buy', 1, 1000n, 1000n), swap(WALLET, 'sell', 2, 1000n, 1500n)],
			[],
		)
		const orderedSellFirst = computePositions(
			[swap(WALLET, 'sell', 1, 1000n, 1500n), swap(WALLET, 'buy', 2, 1000n, 1000n)],
			[],
		)

		expect(orderedBuyFirst.positions[0]?.realizedLamports).toBe(500n)
		expect(orderedSellFirst.positions[0]?.realizedLamports).toBe(1500n)
		expect(orderedSellFirst.positions[0]?.balanceToken).toBe(1000n)
	})
})

describe('computePositions: нереализованный PnL', () => {
	it('считается по последней цене токена, а точки — по цене своей сделки', () => {
		const result = computePositions(
			[swap(WALLET, 'buy', 1, 1000n, 1000n), swap(OTHER, 'buy', 2, 1000n, 3000n)],
			[],
		)
		const walletA = result.positions.find((item) => item.wallet === WALLET)

		// Цена последней сделки: 3 лампорта за токен. У WALLET 1000 токенов, база 1000.
		expect(walletA?.unrealizedLamports).toBe(2000n)
		expect(result.points.find((point) => point.wallet === WALLET)?.unrealizedLamports).toBe(0n)
	})
})
