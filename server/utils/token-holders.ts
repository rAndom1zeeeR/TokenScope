import { fetchEncodedAccounts, getAddressDecoder, type Address } from '@solana/kit'
import type { TokenHolder } from '#shared/types/token'

// Токен-аккаунт: mint (32 байта), затем владелец (32 байта)
const TOKEN_ACCOUNT_OWNER_OFFSET = 32
const TOKEN_ACCOUNT_OWNER_END = 64

/**
 * Топ-20 по балансу. Публичный RPC часто отдаёт 429 на `getTokenLargestAccounts`:
 * тогда карточка покажет пустой список, а не ошибку.
 */
const loadTopHolders = async (mint: Address): Promise<TokenHolder[]> => {
	const rpc = useSolanaRpc()
	const { value } = await withRetry(() => rpc.getTokenLargestAccounts(mint).send(), {
		attempts: 2,
	})
	const accounts = await withRetry(
		() =>
			fetchEncodedAccounts(
				rpc,
				value.map((entry) => entry.address),
			),
		{ attempts: 2 },
	)

	return value.flatMap((entry, index) => {
		const account = accounts[index]
		if (!account?.exists || account.data.length < TOKEN_ACCOUNT_OWNER_END) return []
		if (entry.amount === '0') return []

		const owner = getAddressDecoder().decode(
			account.data.subarray(TOKEN_ACCOUNT_OWNER_OFFSET, TOKEN_ACCOUNT_OWNER_END),
		)
		return [{ address: owner, amount: entry.amount }]
	})
}

export const getTopHolders = defineCachedFunction(loadTopHolders, {
	name: 'holders',
	group: 'tokens',
	maxAge: 60,
	getKey: (mint: Address) => mint,
})
