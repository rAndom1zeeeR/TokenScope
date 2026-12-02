<script setup lang="ts">
import type { TableColumn } from '@nuxt/ui'
import type { LiveSwap } from '#shared/types/live'

interface Props {
	address: string
	decimals: number | null
}

const VISIBLE_LIMIT = 50

const props = defineProps<Props>()

const { status, feed } = useLiveSwaps(() => props.address)

const isPaused = ref(false)
const frozenFeed = shallowRef<LiveSwap[]>([])

const rows = computed(() =>
	(isPaused.value ? frozenFeed.value : feed.value).slice(0, VISIBLE_LIMIT),
)

// Сколько свопов пришло после паузы: они сверху ленты, до первого уже показанного
const pendingCount = computed(() => {
	if (!isPaused.value) return 0
	const topSignature = frozenFeed.value[0]?.signature
	const index = feed.value.findIndex((swap) => swap.signature === topSignature)
	return index === -1 ? feed.value.length : index
})

const statusView = {
	connecting: { color: 'neutral', label: 'Connecting' },
	live: { color: 'success', label: 'Live' },
	reconnecting: { color: 'warning', label: 'Reconnecting' },
} as const

const sideView = {
	buy: { color: 'success', label: 'Buy' },
	sell: { color: 'error', label: 'Sell' },
} as const

const right = { class: { th: 'text-right', td: 'text-right' } }

const columns: TableColumn<LiveSwap>[] = [
	{ accessorKey: 'ts', header: 'Time', enableSorting: false },
	{ accessorKey: 'side', header: 'Side', enableSorting: false },
	{ accessorKey: 'wallet', header: 'Wallet', enableSorting: false },
	{ accessorKey: 'amountToken', header: 'Amount', enableSorting: false, meta: right },
	{ accessorKey: 'amountLamports', header: 'SOL', enableSorting: false, meta: right },
]

const handleTogglePause = () => {
	if (!isPaused.value) frozenFeed.value = feed.value
	isPaused.value = !isPaused.value
}

const handleShowNew = () => {
	isPaused.value = false
}
</script>

<template>
	<TokensCard title="Live trades" hint="New bonding-curve swaps as the indexer picks them up.">
		<div class="flex flex-wrap items-center gap-2">
			<UBadge
				:color="statusView[status].color"
				variant="subtle"
				:aria-live="status === 'live' ? 'off' : 'polite'"
			>
				{{ statusView[status].label }}
			</UBadge>
			<UButton
				:icon="isPaused ? 'i-lucide-play' : 'i-lucide-pause'"
				:aria-label="isPaused ? 'Resume live trades' : 'Pause live trades'"
				color="neutral"
				variant="outline"
				size="xs"
				@click="handleTogglePause"
			>
				{{ isPaused ? 'Resume' : 'Pause' }}
			</UButton>
			<UButton
				v-if="pendingCount > 0"
				color="primary"
				variant="soft"
				size="xs"
				icon="i-lucide-arrow-up"
				@click="handleShowNew"
			>
				{{ pendingCount }} new
			</UButton>
		</div>

		<p v-if="!rows.length" class="text-sm text-muted">
			No new trades yet. Swaps show up here as soon as they are indexed.
		</p>

		<UTable
			v-else
			:data="rows"
			:columns="columns"
			class="rounded-lg border border-default"
			:ui="{ th: 'text-xs font-normal text-muted', td: 'font-mono text-sm' }"
		>
			<template #ts-cell="{ row }">{{ formatDateTime(row.original.ts) }}</template>
			<template #side-cell="{ row }">
				<UBadge :color="sideView[row.original.side].color" variant="subtle" class="font-sans">
					{{ sideView[row.original.side].label }}
				</UBadge>
			</template>
			<template #wallet-cell="{ row }">
				<NuxtLink :to="`/wallets/${row.original.wallet}`" class="hover:text-primary">
					{{ shortAddress(row.original.wallet) }}
				</NuxtLink>
			</template>
			<template #amountToken-cell="{ row }">
				{{ formatRawTokenAmount(row.original.amountToken, decimals) }}
			</template>
			<template #amountLamports-cell="{ row }">
				{{ formatLamports(row.original.amountLamports) }}
			</template>
		</UTable>
	</TokensCard>
</template>
