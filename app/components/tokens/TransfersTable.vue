<script setup lang="ts">
import type { TableColumn } from '@nuxt/ui'
import type { TokenTransfer } from '#shared/types/ledger'

interface Props {
	rows: TokenTransfer[]
	decimals: number | null
}

defineProps<Props>()

const columns: TableColumn<TokenTransfer>[] = [
	{ accessorKey: 'ts', header: 'Time', enableSorting: false },
	{ accessorKey: 'fromWallet', header: 'From', enableSorting: false },
	{ accessorKey: 'toWallet', header: 'To', enableSorting: false },
	{
		accessorKey: 'amountToken',
		header: 'Amount',
		enableSorting: false,
		meta: { class: { th: 'text-right', td: 'text-right' } },
	},
]
</script>

<template>
	<UTable
		:data="rows"
		:columns="columns"
		class="rounded-xl border border-default"
		:ui="{ th: 'text-xs font-normal text-muted', td: 'font-mono text-sm' }"
	>
		<template #ts-cell="{ row }">{{ formatDateTime(row.original.ts) }}</template>

		<template #fromWallet-cell="{ row }">
			<NuxtLink :to="`/wallets/${row.original.fromWallet}`" class="hover:text-primary">
				{{ shortAddress(row.original.fromWallet) }}
			</NuxtLink>
		</template>

		<template #toWallet-cell="{ row }">
			<NuxtLink :to="`/wallets/${row.original.toWallet}`" class="hover:text-primary">
				{{ shortAddress(row.original.toWallet) }}
			</NuxtLink>
		</template>

		<template #amountToken-cell="{ row }">
			{{ formatRawTokenAmount(row.original.amountToken, decimals) }}
		</template>
	</UTable>
</template>
