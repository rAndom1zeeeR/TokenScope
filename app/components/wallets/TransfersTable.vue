<script setup lang="ts">
import type { TableColumn } from '@nuxt/ui'
import type { WalletTransfer } from '#shared/types/ledger'

interface Props {
	rows: WalletTransfer[]
}

defineProps<Props>()

const columns: TableColumn<WalletTransfer>[] = [
	{ accessorKey: 'ts', header: 'Time', enableSorting: false },
	{ accessorKey: 'direction', header: 'Direction', enableSorting: false },
	{ accessorKey: 'token', header: 'Token', enableSorting: false },
	{ accessorKey: 'counterparty', header: 'Counterparty', enableSorting: false },
	{
		accessorKey: 'amountToken',
		header: 'Amount',
		enableSorting: false,
		meta: { class: { th: 'text-right', td: 'text-right' } },
	},
]

const directionView = {
	in: { color: 'success', label: 'In' },
	out: { color: 'warning', label: 'Out' },
} as const
</script>

<template>
	<UTable
		:data="rows"
		:columns="columns"
		class="rounded-xl border border-default"
		:ui="{ th: 'text-xs font-normal text-muted', td: 'font-mono text-sm' }"
	>
		<template #ts-cell="{ row }">{{ formatDateTime(row.original.ts) }}</template>

		<template #direction-cell="{ row }">
			<UBadge
				:color="directionView[row.original.direction].color"
				variant="subtle"
				class="font-sans"
			>
				{{ directionView[row.original.direction].label }}
			</UBadge>
		</template>

		<template #token-cell="{ row }">
			<NuxtLink :to="`/tokens/${row.original.token}`" class="hover:text-primary">
				{{ shortAddress(row.original.token) }}
			</NuxtLink>
		</template>

		<template #counterparty-cell="{ row }">
			<NuxtLink :to="`/wallets/${row.original.counterparty}`" class="hover:text-primary">
				{{ shortAddress(row.original.counterparty) }}
			</NuxtLink>
		</template>

		<template #amountToken-cell="{ row }">
			{{ formatRawTokenAmount(row.original.amountToken, row.original.decimals) }}
		</template>
	</UTable>
</template>
