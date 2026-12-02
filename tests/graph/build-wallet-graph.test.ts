import { describe, expect, it } from 'vitest'
import { buildWalletGraph } from '../../server/utils/graph/build-wallet-graph'
import { BUNDLED_MIN_WALLETS, GRAPH_LIMITS } from '../../server/utils/graph/rules'

const input = (overrides: Partial<Parameters<typeof buildWalletGraph>[0]> = {}) => ({
	token: 'TOKEN',
	transfers: [] as Parameters<typeof buildWalletGraph>[0]['transfers'],
	swaps: [] as Parameters<typeof buildWalletGraph>[0]['swaps'],
	excluded: new Set<string>(),
	truncated: false,
	...overrides,
})

describe('buildWalletGraph', () => {
	it('агрегирует переводы по паре кошельков', () => {
		const graph = buildWalletGraph(
			input({
				transfers: [
					{ fromWallet: 'A', toWallet: 'B', amountToken: '10' },
					{ fromWallet: 'A', toWallet: 'B', amountToken: '5' },
				],
			}),
		)

		expect(graph.edges).toEqual([{ source: 'A', target: 'B', count: 2, amountToken: '15' }])
		expect(graph.nodes.map((node) => node.id).sort()).toEqual(['A', 'B'])
	})

	it('исключает адреса из конфигурации и хабы до раскладки', () => {
		const hub = Array.from({ length: GRAPH_LIMITS.hubDegree + 1 }, (_, index) => ({
			fromWallet: 'HUB',
			toWallet: `W${index}`,
			amountToken: '1',
		}))
		const graph = buildWalletGraph(
			input({
				transfers: [...hub, { fromWallet: 'A', toWallet: 'CEX', amountToken: '1' }],
				excluded: new Set(['CEX']),
			}),
		)

		expect(graph.nodes.map((node) => node.id)).not.toContain('HUB')
		expect(graph.nodes.map((node) => node.id)).not.toContain('CEX')
	})

	it('группирует кошельки, купившие в одном слоте, в кластер bundled', () => {
		const buyers = Array.from({ length: BUNDLED_MIN_WALLETS }, (_, index) => `B${index}`)
		const graph = buildWalletGraph(
			input({
				swaps: buyers.map((wallet) => ({ wallet, side: 'buy', slot: 100, amountLamports: '1000' })),
			}),
		)

		expect(graph.clusters).toHaveLength(1)
		expect(graph.clusters[0]?.tags).toEqual(['bundled'])
		expect(graph.clusters[0]?.wallets.sort()).toEqual([...buyers].sort())
		expect(graph.nodes.every((node) => node.cluster === graph.clusters[0]?.id)).toBe(true)
	})

	it('не объединяет покупки в разных слотах', () => {
		const graph = buildWalletGraph(
			input({
				swaps: [
					{ wallet: 'A', side: 'buy', slot: 1, amountLamports: '1' },
					{ wallet: 'B', side: 'buy', slot: 2, amountLamports: '1' },
					{ wallet: 'C', side: 'buy', slot: 3, amountLamports: '1' },
				],
			}),
		)
		expect(graph.clusters).toEqual([])
	})
})
