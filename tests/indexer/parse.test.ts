import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { toIndexedTransaction, type RpcTransaction } from '../../server/utils/indexer/normalize'
import { parseSwap, parseTransfers } from '../../server/utils/indexer/parse'
import type { IndexerTarget, IndexedTransaction } from '../../server/utils/indexer/types'

const GLOVA: IndexerTarget = {
	mint: '7h1aZqH2698SmCiHr6Y42shW8jReE4vMfdVVdvkwpump',
	curve: 'Ej9ojmtzXRfyLFsPQzrVXhQTVS883eDb8x3D1gSRMpd1',
}
const USDC_MINT = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'

const loadTransaction = (name: string): IndexedTransaction => {
	const raw = JSON.parse(
		readFileSync(`tests/fixtures/solana/${name}.json`, 'utf8'),
	) as RpcTransaction & { signature: string }
	return toIndexedTransaction(raw.signature, raw)
}

describe('parseSwap на кривой pump.fun', () => {
	it('покупка: кошелёк получает токены, кривая получает SOL', () => {
		const swap = parseSwap(loadTransaction('pump-buy'), GLOVA)

		expect(swap).toMatchObject({
			side: 'buy',
			wallet: 'BwWK17cbHxwWBKZkUYvzxLcNQ1YVyaFezduWbtm2de6s',
			amountToken: 775_947_397_130n,
			amountLamports: 24_958_502n,
			slot: 476_497_919,
		})
	})

	it('продажа: токены уходят на кривую, SOL возвращается кошельку', () => {
		const swap = parseSwap(loadTransaction('pump-sell'), GLOVA)

		expect(swap).toMatchObject({
			side: 'sell',
			wallet: 'BwWK17cbHxwWBKZkUYvzxLcNQ1YVyaFezduWbtm2de6s',
			amountToken: 353_610_733_549n,
			amountLamports: 12_655_329n,
		})
	})

	it('продажа через SellV2: комиссия и рента не попадают в сумму в SOL', () => {
		const swap = parseSwap(loadTransaction('pump-sell-v2'), GLOVA)

		expect(swap).toMatchObject({
			side: 'sell',
			wallet: 'EAcz3oM76oggzNvVRrqhFX1XVGjQYZ2jwEdugrvapaJf',
			amountToken: 3_470_075_086_473n,
			amountLamports: 136_132_233n,
		})
	})

	it('перевод USDC без кривой не считается свопом', () => {
		expect(parseSwap(loadTransaction('usdc-transfer'), GLOVA)).toBeNull()
	})

	it('неуспешная транзакция пропускается', () => {
		const failed = { ...loadTransaction('pump-buy'), failed: true }
		expect(parseSwap(failed, GLOVA)).toBeNull()
	})
})

describe('parseTransfers', () => {
	it('перевод USDC: один перевод 10 единиц между двумя владельцами', () => {
		const transfers = parseTransfers(loadTransaction('usdc-transfer'), {
			mint: USDC_MINT,
			curve: GLOVA.curve,
		})

		expect(transfers).toEqual([
			expect.objectContaining({
				ordinal: 0,
				fromWallet: '8AZfksWADcVrXLqHeJdHQTj58QRHuAcZtVWED5UjHyi3',
				toWallet: 'CKDDpgYMAe4ukKzsNtFCpC4o6Niks4AgHpPNBoLNXeUx',
				amountToken: 10n,
				slot: 476_503_691,
			}),
		])
	})

	it('транзакции с кривой отдаются свопам, а не переводам', () => {
		expect(parseTransfers(loadTransaction('pump-buy'), GLOVA)).toEqual([])
	})
})
