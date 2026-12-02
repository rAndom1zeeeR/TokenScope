<script setup lang="ts">
import type { WalletGraph } from '#shared/types/graph'

const route = useRoute()
const address = computed(() => String(route.params.address))

const {
	data: graph,
	error,
	isPending,
	isError,
	refetch,
} = useApiQuery<WalletGraph>('token-graph', () => `/api/tokens/${address.value}/graph`)

const selectedWallet = ref<string | null>(null)

const isEmpty = computed(() => !isPending.value && !isError.value && !graph.value?.nodes.length)

const selectedNode = computed(
	() => graph.value?.nodes.find((node) => node.id === selectedWallet.value) ?? null,
)

const selectedEdges = computed(() => {
	const wallet = selectedWallet.value
	if (!wallet || !graph.value) return []
	return graph.value.edges.filter((edge) => edge.source === wallet || edge.target === wallet)
})

const clusterTagLabel = (tag: string) =>
	tag === 'bundled' ? 'same-slot buys' : 'fan-out transfers'

const openWallet = (wallet: string) => navigateTo(`/wallets/${wallet}`)
</script>

<template>
	<div class="flex flex-col gap-6">
		<DataState
			:is-pending="isPending"
			:is-error="isError"
			:is-empty="isEmpty"
			:error-message="describeApiError(error)"
			empty-title="No links yet"
			empty-description="Transfers between wallets appear here after the indexer processes this token's transactions."
			@retry="refetch()"
		>
			<template v-if="graph">
				<ClientOnly>
					<TokensLinksGraph
						:graph="graph"
						@select="(wallet) => (selectedWallet = wallet)"
						@open="openWallet"
					/>
					<template #fallback>
						<USkeleton class="h-[420px] rounded-xl" />
					</template>
				</ClientOnly>

				<p v-if="graph.truncated" class="text-xs text-muted">
					Showing the latest transfers only. Older links are not drawn.
				</p>

				<section
					v-if="selectedNode"
					class="flex flex-col gap-2 rounded-xl border border-default p-4"
				>
					<div class="flex flex-wrap items-center justify-between gap-2">
						<NuxtLink
							:to="`/wallets/${selectedNode.id}`"
							class="font-mono text-sm hover:text-primary"
						>
							{{ shortAddress(selectedNode.id) }}
						</NuxtLink>
						<span class="text-xs text-muted">Double-click the node to open the wallet</span>
					</div>
					<p class="text-sm">
						Volume {{ formatLamports(selectedNode.volumeLamports) }} ·
						{{ selectedEdges.length }} transfer links
					</p>
					<p v-if="selectedNode.cluster" class="text-xs text-muted">
						Looks like a related wallet group. This is not proof of a single owner.
					</p>
				</section>

				<section v-if="graph.clusters.length" class="flex flex-col gap-2">
					<h2 class="font-semibold">Possibly related wallets</h2>
					<ul class="flex flex-col gap-2">
						<li
							v-for="cluster in graph.clusters"
							:key="cluster.id"
							class="flex flex-wrap items-center gap-2 rounded-xl border border-default p-3 text-sm"
						>
							<UBadge v-for="tag in cluster.tags" :key="tag" variant="subtle" color="warning">
								{{ clusterTagLabel(tag) }}
							</UBadge>
							<span class="text-muted">{{ cluster.wallets.length }} wallets</span>
						</li>
					</ul>
				</section>
			</template>
		</DataState>
	</div>
</template>
