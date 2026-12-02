import { address as toAddress, type Address } from '@solana/kit'
import { eq, sql } from 'drizzle-orm'
import { useDb } from '../../db/client'
import {
	indexerCursor,
	swaps as swapsTable,
	transfers as transfersTable,
	watchedTokens,
} from '../../db/schema'
import { SWAPS_CHANNEL } from '../live/hub'
import { deriveBondingCurve } from '../token-curve'
import { parseSwap, parseTransfers } from './parse'
import {
	fetchIndexedTransaction,
	fetchMintedAt,
	fetchSignatures,
	type SignatureEntry,
} from './rpc-source'
import type { IndexerTarget, SwapEvent, TransferEvent } from './types'

/** Сколько транзакций за один прогон. Публичный RPC режет частоту, поэтому прогон маленький. */
const MAX_TRANSACTIONS_PER_RUN = 200

/** Курсор переводов живёт отдельно от курсора кривой: переводы ходят по подписям самого минта. */
const transferCursorKey = (mint: string) => `${mint}#transfers`

export interface TokenSyncResult {
	token: string
	scanned: number
	swaps: number
	transfers: number
	/** Кошельки, у которых появились новые строки. По ним пересчитывается PnL. */
	wallets: string[]
}

const toSwapRow = (token: string, swap: SwapEvent) => ({
	signature: swap.signature,
	token,
	wallet: swap.wallet,
	side: swap.side,
	amountToken: swap.amountToken.toString(),
	amountLamports: swap.amountLamports.toString(),
	slot: swap.slot,
	ts: swap.ts,
})

const toTransferRow = (token: string, transfer: TransferEvent) => ({
	signature: transfer.signature,
	ordinal: transfer.ordinal,
	token,
	fromWallet: transfer.fromWallet,
	toWallet: transfer.toWallet,
	amountToken: transfer.amountToken.toString(),
	slot: transfer.slot,
	ts: transfer.ts,
})

/**
 * Одна синхронизация минта: курсор → подписи кривой → разбор → upsert → сдвиг курсора.
 * Курсор двигается в той же транзакции, что и вставки: при сбое повтор начнётся с того же места.
 * Повторный прогон не плодит строки: `ON CONFLICT DO NOTHING` по подписи.
 */
export const syncToken = async (mint: string): Promise<TokenSyncResult> => {
	const db = useDb()
	const rpc = useIndexerRpc()
	const curve = await deriveBondingCurve(toAddress(mint))
	const target: IndexerTarget = { mint, curve }

	const [cursor] = await db.select().from(indexerCursor).where(eq(indexerCursor.token, mint))
	const signatures = await fetchSignatures(rpc, curve, cursor?.lastSignature ?? null)
	const batch = signatures.reverse().slice(0, MAX_TRANSACTIONS_PER_RUN)
	const last = batch.at(-1)

	if (!cursor) await rememberMintedAt(mint)

	const swaps: SwapEvent[] = []
	if (last) {
		for (const entry of batch) {
			if (entry.failed) continue
			const indexed = await fetchIndexedTransaction(rpc, entry.signature)
			const swap = parseSwap(indexed, target)
			if (swap) swaps.push(swap)
		}
		await db.transaction(async (tx) => {
			if (swaps.length > 0) {
				await tx
					.insert(swapsTable)
					.values(swaps.map((swap) => toSwapRow(mint, swap)))
					.onConflictDoNothing()
				// NOTIFY уходит при коммите транзакции, поэтому подписчики читают уже записанные строки
				await tx.execute(sql`select pg_notify(${SWAPS_CHANNEL}, ${mint})`)
			}
			await tx
				.insert(indexerCursor)
				.values(toCursorRow(mint, last))
				.onConflictDoUpdate({
					target: indexerCursor.token,
					set: { lastSignature: last.signature, lastSlot: last.slot, updatedAt: new Date() },
				})
		})
	}

	const transfers = await syncMintTransfers(mint, curve)

	return {
		token: mint,
		scanned: batch.length,
		swaps: swaps.length,
		transfers: transfers.length,
		wallets: uniqueWallets([
			...swaps.map((swap) => swap.wallet),
			...transfers.flatMap((transfer) => [transfer.fromWallet, transfer.toWallet]),
		]),
	}
}

/**
 * Переводы между кошельками: подписи самого минта, без кривой. Транзакции с движением по кривой
 * `parseTransfers` отбрасывает сам, поэтому свопы не попадают в переводы дважды.
 */
const syncMintTransfers = async (mint: string, curve: Address): Promise<TransferEvent[]> => {
	const db = useDb()
	const rpc = useIndexerRpc()
	const cursorKey = transferCursorKey(mint)

	const [cursor] = await db.select().from(indexerCursor).where(eq(indexerCursor.token, cursorKey))
	const signatures = await fetchSignatures(rpc, toAddress(mint), cursor?.lastSignature ?? null)
	const batch = signatures.reverse().slice(0, MAX_TRANSACTIONS_PER_RUN)
	const last = batch.at(-1)
	if (!last) return []

	const target: IndexerTarget = { mint, curve }
	const transfers: TransferEvent[] = []
	for (const entry of batch) {
		if (entry.failed) continue
		const indexed = await fetchIndexedTransaction(rpc, entry.signature)
		transfers.push(...parseTransfers(indexed, target))
	}

	await db.transaction(async (tx) => {
		if (transfers.length > 0) {
			await tx
				.insert(transfersTable)
				.values(transfers.map((transfer) => toTransferRow(mint, transfer)))
				.onConflictDoNothing()
		}
		await tx
			.insert(indexerCursor)
			.values(toCursorRow(cursorKey, last))
			.onConflictDoUpdate({
				target: indexerCursor.token,
				set: { lastSignature: last.signature, lastSlot: last.slot, updatedAt: new Date() },
			})
	})

	return transfers
}

const toCursorRow = (token: string, entry: SignatureEntry) => ({
	token,
	lastSignature: entry.signature,
	lastSlot: entry.slot,
})

const uniqueWallets = (wallets: string[]) => [...new Set(wallets)]

/** Возраст монеты пишем один раз, на первом прогоне: длинная история на публичном RPC дорогая. */
const rememberMintedAt = async (mint: string) => {
	const mintedAt = await fetchMintedAt(useIndexerRpc(), toAddress(mint))
	if (!mintedAt) return

	await useDb()
		.insert(watchedTokens)
		.values({ address: mint, mintedAt })
		.onConflictDoUpdate({ target: watchedTokens.address, set: { mintedAt } })
}
