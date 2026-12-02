<script setup lang="ts">
import Graph from 'graphology'
import forceAtlas2 from 'graphology-layout-forceatlas2'
import Sigma from 'sigma'
import type { WalletGraph } from '#shared/types/graph'

interface Props {
	graph: WalletGraph
}

interface Emits {
	select: [wallet: string]
	open: [wallet: string]
}

const props = defineProps<Props>()
const emit = defineEmits<Emits>()

const LAYOUT_ITERATIONS = 150
const CLUSTER_PALETTE = ['#f59e0b', '#8b5cf6', '#06b6d4', '#ec4899', '#84cc16', '#f97316']
const UNCLUSTERED_COLOR = '#71717a'

const container = ref<HTMLElement | null>(null)
const renderer = shallowRef<Sigma | null>(null)

const clusterColor = (clusterId: string | null) => {
	if (!clusterId) return UNCLUSTERED_COLOR
	const index = Number(clusterId.replace('c', '')) - 1
	return CLUSTER_PALETTE[index % CLUSTER_PALETTE.length] ?? UNCLUSTERED_COLOR
}

/** Размер по объёму в SOL, логарифмически: крупные кошельки не закрывают остальные. */
const nodeSize = (volumeLamports: string) => {
	const sol = Number(volumeLamports) / 1_000_000_000
	return 4 + Math.log10(1 + sol) * 4
}

const buildGraph = (data: WalletGraph) => {
	const graph = new Graph({ type: 'directed' })

	for (const node of data.nodes) {
		graph.addNode(node.id, {
			x: Math.random(),
			y: Math.random(),
			size: nodeSize(node.volumeLamports),
			color: clusterColor(node.cluster),
			label: shortAddress(node.id),
		})
	}

	for (const edge of data.edges) {
		if (!graph.hasNode(edge.source) || !graph.hasNode(edge.target)) continue
		graph.addEdgeWithKey(`${edge.source}>${edge.target}`, edge.source, edge.target, {
			size: Math.min(1 + edge.count, 6),
			color: '#52525b',
		})
	}

	forceAtlas2.assign(graph, {
		iterations: LAYOUT_ITERATIONS,
		settings: forceAtlas2.inferSettings(graph),
	})

	return graph
}

const mountRenderer = (data: WalletGraph) => {
	if (!container.value) return

	const instance = new Sigma(buildGraph(data), container.value, {
		renderEdgeLabels: false,
		labelColor: { color: '#d4d4d8' },
		labelSize: 11,
		defaultEdgeType: 'line',
	})

	instance.on('clickNode', ({ node }) => emit('select', node))
	instance.on('doubleClickNode', ({ node }) => emit('open', node))
	renderer.value = instance
}

const destroyRenderer = () => {
	renderer.value?.kill()
	renderer.value = null
}

onMounted(() => mountRenderer(props.graph))

onBeforeUnmount(destroyRenderer)

watch(
	() => props.graph,
	(nextGraph) => {
		destroyRenderer()
		mountRenderer(nextGraph)
	},
)
</script>

<template>
	<div
		ref="container"
		class="h-[420px] w-full overflow-hidden rounded-xl border border-default bg-elevated"
	/>
</template>
