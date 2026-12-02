import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { eq } from 'drizzle-orm'
import { migrate } from 'drizzle-orm/libsql/migrator'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { openSqlite, type Db } from '../../server/db/sqlite'
import { swaps, traderPositions } from '../../server/db/schema'
import { recomputePnl } from '../../server/utils/pnl/recompute'

let testDb: Db

vi.mock('../../server/db/client', () => ({
	useDb: () => testDb,
}))

const MIGRATIONS_DIR = join(process.cwd(), 'server/db/migrations/sqlite')
const TOKEN = 'TOKEN'
const WALLET = 'WALLET'

let dir: string

beforeEach(async () => {
	dir = mkdtempSync(join(tmpdir(), 'tokenscope-pnl-'))
	testDb = openSqlite(`file:${join(dir, 'pnl.db')}`)
	await migrate(testDb, { migrationsFolder: MIGRATIONS_DIR })
})

afterEach(() => {
	testDb.$client.close()
	rmSync(dir, { recursive: true, force: true })
})

const trade = (
	signature: string,
	side: 'buy' | 'sell',
	amountToken: string,
	amountLamports: string,
	slot: number,
) => ({
	signature,
	token: TOKEN,
	wallet: WALLET,
	side,
	amountToken,
	amountLamports,
	slot,
	ts: new Date(slot * 1000),
})

describe('пересчёт PnL на SQLite', () => {
	it('пишет позицию трейдера: баланс, объём и число сделок точно', async () => {
		await testDb
			.insert(swaps)
			.values([
				trade('b1', 'buy', '1000', '500', 1),
				trade('b2', 'buy', '500', '300', 2),
				trade('s1', 'sell', '600', '600', 3),
			])

		const result = await recomputePnl(TOKEN, [WALLET])
		expect(result).toMatchObject({ wallets: 1, positions: 1 })

		const [position] = await testDb
			.select()
			.from(traderPositions)
			.where(eq(traderPositions.wallet, WALLET))
		expect(position?.balanceToken).toBe('900')
		expect(position?.volumeLamports).toBe('1400')
		expect(position?.tradeCount).toBe(3)
	})
})
