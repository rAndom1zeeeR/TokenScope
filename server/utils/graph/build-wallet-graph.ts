import type { GraphCluster, GraphEdge, GraphNode, WalletGraph } from '#shared/types/graph'
import { createUnionFind } from './union-find'
import { BUNDLED_MIN_WALLETS, CLUSTER_TAGS, FAN_OUT_MIN_RECIPIENTS, GRAPH_LIMITS } from './rules'

export interface GraphTransfer {
	fromWallet: string
	toWallet: string
	amountToken: string
}

export interface GraphSwap {
	wallet: string
	side: 'buy' | 'sell'
	slot: number
	amountLamports: string
}

export interface GraphInput {
	token: string
	transfers: GraphTransfer[]
	swaps: GraphSwap[]
	excluded: ReadonlySet<string>
	truncated: boolean
}

interface ClusterHit {
	tag: string
	wallets: string[]
}

const sumBig = (values: string[]) => values.reduce((total, value) => total + BigInt(value), 0n)

const countDegrees = (transfers: GraphTransfer[]) => {
	const counterparties = new Map<string, Set<string>>()
	const link = (from: string, to: string) => {
		counterparties.set(from, (counterparties.get(from) ?? new Set()).add(to))
	}
	for (const transfer of transfers) {
		link(transfer.fromWallet, transfer.toWallet)
		link(transfer.toWallet, transfer.fromWallet)
	}
	return new Map([...counterparties].map(([wallet, peers]) => [wallet, peers.size]))
}

/** Слот покупателей: кошельки, купившие в одном слоте, почти всегда пришли одной связкой. */
const sameSlotBuyers = (swaps: GraphSwap[]): ClusterHit[] => {
	const buyersBySlot = new Map<number, Set<string>>()
	for (const swap of swaps) {
		if (swap.side !== 'buy') continue
		buyersBySlot.set(swap.slot, (buyersBySlot.get(swap.slot) ?? new Set()).add(swap.wallet))
	}
	return [...buyersBySlot.values()]
		.filter((buyers) => buyers.size >= BUNDLED_MIN_WALLETS)
		.map((buyers) => ({ tag: CLUSTER_TAGS.bundled, wallets: [...buyers] }))
}

/** Веер: один отправитель раздаёт токен многим кошелькам. */
const fanOutSenders = (transfers: GraphTransfer[]): ClusterHit[] => {
	const recipientsBySender = new Map<string, Set<string>>()
	for (const transfer of transfers) {
		const recipients = recipientsBySender.get(transfer.fromWallet) ?? new Set<string>()
		recipients.add(transfer.toWallet)
		recipientsBySender.set(transfer.fromWallet, recipients)
	}
	return [...recipientsBySender]
		.filter(([, recipients]) => recipients.size >= FAN_OUT_MIN_RECIPIENTS)
		.map(([sender, recipients]) => ({
			tag: CLUSTER_TAGS.fanOut,
			wallets: [sender, ...recipients],
		}))
}

const pickNodeWallets = (
	candidates: string[],
	degrees: Map<string, number>,
	volumes: Map<string, bigint>,
	excluded: ReadonlySet<string>,
) => {
	const volumeOf = (wallet: string) => volumes.get(wallet) ?? 0n
	const degreeOf = (wallet: string) => degrees.get(wallet) ?? 0
	const eligible = candidates.filter(
		(wallet) => !excluded.has(wallet) && degreeOf(wallet) <= GRAPH_LIMITS.hubDegree,
	)
	const ranked = eligible.sort((a, b) => {
		if (volumeOf(a) !== volumeOf(b)) return volumeOf(a) > volumeOf(b) ? -1 : 1
		return degreeOf(b) - degreeOf(a)
	})
	return new Set(ranked.slice(0, GRAPH_LIMITS.maxNodes))
}

const aggregateEdges = (transfers: GraphTransfer[], wallets: Set<string>): GraphEdge[] => {
	const byPair = new Map<string, { source: string; target: string; amounts: string[] }>()
	for (const transfer of transfers) {
		const { fromWallet: source, toWallet: target } = transfer
		if (source === target || !wallets.has(source) || !wallets.has(target)) continue
		const key = `${source}>${target}`
		const edge = byPair.get(key) ?? { source, target, amounts: [] }
		edge.amounts.push(transfer.amountToken)
		byPair.set(key, edge)
	}
	return [...byPair.values()].map((edge) => ({
		source: edge.source,
		target: edge.target,
		count: edge.amounts.length,
		amountToken: sumBig(edge.amounts).toString(),
	}))
}

const buildClusters = (
	hits: ClusterHit[],
	wallets: Set<string>,
): { clusters: GraphCluster[]; clusterByWallet: Map<string, string> } => {
	const unions = createUnionFind()
	for (const hit of hits) {
		const members = hit.wallets.filter((wallet) => wallets.has(wallet))
		for (const wallet of members.slice(1)) unions.union(members[0] ?? wallet, wallet)
	}

	const clusters: GraphCluster[] = []
	const clusterByWallet = new Map<string, string>()
	for (const group of unions.groups()) {
		if (group.length < 2) continue
		const id = `c${clusters.length + 1}`
		const tags = new Set(
			hits
				.filter((hit) => hit.wallets.some((wallet) => group.includes(wallet)))
				.map((hit) => hit.tag),
		)
		clusters.push({ id, tags: [...tags], wallets: group })
		for (const wallet of group) clusterByWallet.set(wallet, id)
	}
	return { clusters, clusterByWallet }
}

/** Граф переводов токена. Хабы и исключённые адреса (пулы, биржи) отрезаются до раскладки. */
export const buildWalletGraph = (input: GraphInput): WalletGraph => {
	const degrees = countDegrees(input.transfers)
	const volumes = new Map<string, bigint>()
	for (const swap of input.swaps) {
		volumes.set(swap.wallet, (volumes.get(swap.wallet) ?? 0n) + BigInt(swap.amountLamports))
	}

	// Покупатели по кривой переводов не делают, поэтому узлы берём и из переводов, и из свопов
	const candidates = [...new Set([...degrees.keys(), ...volumes.keys()])]
	const wallets = pickNodeWallets(candidates, degrees, volumes, input.excluded)
	const edges = aggregateEdges(input.transfers, wallets)
	const hits = [...sameSlotBuyers(input.swaps), ...fanOutSenders(input.transfers)]
	const { clusters, clusterByWallet } = buildClusters(hits, wallets)

	const nodes: GraphNode[] = [...wallets].map((wallet) => ({
		id: wallet,
		volumeLamports: (volumes.get(wallet) ?? 0n).toString(),
		cluster: clusterByWallet.get(wallet) ?? null,
	}))

	return {
		token: input.token,
		nodes,
		edges,
		clusters,
		truncated: input.truncated,
	}
}
