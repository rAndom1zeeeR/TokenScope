import { createSolanaRpc } from '@solana/kit'
import type { H3Event } from 'h3'

type SolanaRpc = ReturnType<typeof createSolanaRpc>

// По одному клиенту на URL: карточка и индексатор могут смотреть в разные узлы.
const clients = new Map<string, SolanaRpc>()

const getRpcForUrl = (url: string): SolanaRpc => {
	let rpc = clients.get(url)
	if (!rpc) {
		rpc = createSolanaRpc(url)
		clients.set(url, rpc)
	}
	return rpc
}

/**
 * RPC для карточки токена. `event` необязателен: в кэшируемых функциях Nitro его нет,
 * тогда берётся глобальный конфиг.
 */
export const useSolanaRpc = (event?: H3Event) => getRpcForUrl(useRuntimeConfig(event).solanaRpcUrl)

/** RPC индексатора. Без `NUXT_INDEXER_RPC_URL` совпадает с RPC карточки. */
export const useIndexerRpc = () => {
	const { indexerRpcUrl, solanaRpcUrl } = useRuntimeConfig()
	return getRpcForUrl(indexerRpcUrl || solanaRpcUrl)
}
