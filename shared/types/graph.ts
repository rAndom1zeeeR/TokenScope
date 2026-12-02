export interface GraphNode {
	id: string
	volumeLamports: string
	cluster: string | null
}

export interface GraphEdge {
	source: string
	target: string
	count: number
	amountToken: string
}

export interface GraphCluster {
	id: string
	tags: string[]
	wallets: string[]
}

export interface WalletGraph {
	token: string
	nodes: GraphNode[]
	edges: GraphEdge[]
	clusters: GraphCluster[]
	truncated: boolean
}
