<script setup lang="ts">
import type { TableColumn } from '@nuxt/ui'
import type { TokenTrader } from '#shared/types/ledger'
import type { TableSorting } from '../../composables/useRouteList'

interface Props {
	rows: TokenTrader[]
	decimals: number | null
	sorting: TableSorting
}

interface TraderRow extends TokenTrader {
	pnlLamports: string
}

const props = defineProps<Props>()

const emit = defineEmits<{ 'update:sorting': [sorting: TableSorting] }>()

const SortHeader = resolveComponent('TablesSortHeaderButton')

const right = { class: { th: 'text-right', td: 'text-right' } }

const sortable = (label: string): TableColumn<TraderRow>['header'] => {
	return ({ column }) =>
		h(SortHeader, {
			label,
			sorted: column.getIsSorted(),
			onToggle: () => column.toggleSorting(column.getIsSorted() !== 'desc'),
		})
}

const rows = computed<TraderRow[]>(() =>
	props.rows.map((row) => ({
		...row,
		pnlLamports: (BigInt(row.realizedLamports) + BigInt(row.unrealizedLamports)).toString(),
	})),
)

const columns: TableColumn<TraderRow>[] = [
	{ accessorKey: 'wallet', header: 'Wallet', enableSorting: false },
	{
		accessorKey: 'volumeLamports',
		id: 'volume',
		header: sortable('Volume'),
		enableSorting: true,
		meta: right,
	},
	{
		accessorKey: 'pnlLamports',
		id: 'pnl',
		header: sortable('PnL'),
		enableSorting: true,
		meta: right,
	},
	{ accessorKey: 'realizedLamports', header: 'Realized', enableSorting: false, meta: right },
	{
		accessorKey: 'balanceToken',
		id: 'balance',
		header: sortable('Balance'),
		enableSorting: true,
		meta: right,
	},
	{
		accessorKey: 'tradeCount',
		id: 'trades',
		header: sortable('Trades'),
		enableSorting: true,
		meta: right,
	},
	{ accessorKey: 'lastTs', header: 'Last trade', enableSorting: false },
]

const sorting = computed({
	get: () => props.sorting,
	set: (next: TableSorting) => emit('update:sorting', next),
})
</script>

<template>
	<UTable
		v-model:sorting="sorting"
		:data="rows"
		:columns="columns"
		:sorting-options="{ manualSorting: true }"
		class="rounded-xl border border-default"
		:ui="{ th: 'text-xs font-normal text-muted', td: 'font-mono text-sm' }"
	>
		<template #wallet-cell="{ row }">
			<NuxtLink :to="`/wallets/${row.original.wallet}`" class="hover:text-primary">
				{{ shortAddress(row.original.wallet) }}
			</NuxtLink>
		</template>

		<template #volume-cell="{ row }">{{ formatLamports(row.original.volumeLamports) }}</template>

		<template #pnl-cell="{ row }">
			<span :class="BigInt(row.original.pnlLamports) >= 0n ? 'text-success' : 'text-error'">
				{{ formatSignedLamports(row.original.pnlLamports) }}
			</span>
		</template>

		<template #realizedLamports-cell="{ row }">
			{{ formatSignedLamports(row.original.realizedLamports) }}
		</template>

		<template #balance-cell="{ row }">
			{{ formatRawTokenAmount(row.original.balanceToken, decimals) }}
		</template>

		<template #lastTs-cell="{ row }">{{ formatDateTime(row.original.lastTs) }}</template>
	</UTable>
</template>
