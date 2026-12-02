import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { desc } from 'drizzle-orm'
import { migrate } from 'drizzle-orm/libsql/migrator'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { traderPositions, swaps } from '../../server/db/schema'
import { numericSortKey } from '../../server/db/sort'
import { openSqlite, type Db } from '../../server/db/sqlite'
import { readLatestRowid, readTokensWrittenAfter } from '../../server/utils/live/swap-watcher'

const MIGRATIONS_DIR = join(process.cwd(), 'server/db/migrations/sqlite')

let dir: string
let db: Db

beforeEach(async () => {
	dir = mkdtempSync(join(tmpdir(), 'tokenscope-db-'))
	db = openSqlite(`file:${join(dir, 'test.db')}`)
	await migrate(db, { migrationsFolder: MIGRATIONS_DIR })
})

afterEach(() => {
	db.$client.close()
	rmSync(dir, { recursive: true, force: true })
})

const position = (wallet: string, volumeLamports: string) => ({
	token: 'TOKEN',
	wallet,
	balanceToken: '0',
	costBasisLamports: '0',
	realizedLamports: '0',
	unrealizedLamports: '0',
	volumeLamports,
	tradeCount: 1,
	lastTs: new Date(0),
})

const swap = (signature: string, token: string, slot: number) => ({
	signature,
	token,
	wallet: 'WALLET',
	side: 'buy' as const,
	amountToken: '1',
	amountLamports: '1',
	slot,
	ts: new Date(slot),
})

describe('сортировка текстовых сумм', () => {
	it('сортирует по числу, а не по строке', async () => {
		await db
			.insert(traderPositions)
			.values([position('A', '9'), position('B', '10'), position('C', '250000000000')])

		const rows = await db
			.select({ wallet: traderPositions.wallet })
			.from(traderPositions)
			.orderBy(desc(numericSortKey(traderPositions.volumeLamports)))

		expect(rows.map((row) => row.wallet)).toEqual(['C', 'B', 'A'])
	})
})

describe('транзакции', () => {
	it('откатывают вставки целиком, если внутри есть ошибка', async () => {
		await expect(
			db.transaction(async (tx) => {
				await tx.insert(swaps).values([swap('t1', 'TOKEN_A', 1)])
				await tx.insert(swaps).values([swap('t2', 'TOKEN_A', 2)])
				throw new Error('boom')
			}),
		).rejects.toThrow('boom')

		expect(await readLatestRowid(db)).toBe(0)
	})

	it('коммитят вставки с onConflictDoNothing без дублей', async () => {
		await db.transaction(async (tx) => {
			await tx.insert(swaps).values([swap('c1', 'TOKEN_A', 1), swap('c2', 'TOKEN_A', 2)])
		})
		await db.transaction(async (tx) => {
			await tx
				.insert(swaps)
				.values([swap('c2', 'TOKEN_A', 2), swap('c3', 'TOKEN_A', 3)])
				.onConflictDoNothing()
		})

		expect(await readLatestRowid(db)).toBe(3)
	})
})

describe('опрос новых свопов', () => {
	it('отдаёт токены, записанные после курсора, и не повторяет старые', async () => {
		await db.insert(swaps).values([swap('s1', 'TOKEN_A', 1), swap('s2', 'TOKEN_B', 2)])
		const latest = await readLatestRowid(db)
		expect(latest).toBe(2)

		await db.insert(swaps).values([swap('s3', 'TOKEN_C', 3), swap('s4', 'TOKEN_C', 4)])

		const fresh = await readTokensWrittenAfter(db, latest)
		expect(fresh).toEqual({ tokens: ['TOKEN_C'], lastRowid: 4 })

		const afterFresh = await readTokensWrittenAfter(db, fresh.lastRowid)
		expect(afterFresh).toEqual({ tokens: [], lastRowid: 4 })
	})

	it('на пустой базе курсор ноль и новых токенов нет', async () => {
		expect(await readLatestRowid(db)).toBe(0)
		expect(await readTokensWrittenAfter(db, 0)).toEqual({ tokens: [], lastRowid: 0 })
	})
})
