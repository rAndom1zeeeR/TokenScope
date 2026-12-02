<script setup lang="ts">
import type { TableColumn } from '@nuxt/ui'
import type { WalletTrade } from '#shared/types/ledger'

interface Props {
	rows: WalletTrade[]
}

defineProps<Props>()

const right = { class: { th: 'text-right', td: 'text-right' } }

const columns: TableColumn<WalletTrade>[] = [
	{ accessorKey: 'ts', header: 'Time', enableSorting: false },
	{ accessorKey: 'side', header: 'Side', enableSorting: false },
	{ accessorKey: 'token', header: 'Token', enableSorting: false },
	{ accessorKey: 'amountToken', header: 'Amount', enableSorting: false, meta: right },
	{ accessorKey: 'amountLamports', header: 'SOL', enableSorting: false, meta: right },
	{ accessorKey: 'signature', header: 'Tx', enableSorting: false },
]

const sideView = {
	buy: { color: 'success', label: 'Buy' },
	sell: { color: 'error', label: 'Sell' },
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

		<template #side-cell="{ row }">
			<UBadge :color="sideView[row.original.side].color" variant="subtle" class="font-sans">
				{{ sideView[row.original.side].label }}
			</UBadge>
		</template>

		<template #token-cell="{ row }">
			<NuxtLink :to="`/tokens/${row.original.token}`" class="hover:text-primary">
				{{ shortAddress(row.original.token) }}
			</NuxtLink>
		</template>

		<template #amountToken-cell="{ row }">
			{{ formatRawTokenAmount(row.original.amountToken, row.original.decimals) }}
		</template>

		<template #amountLamports-cell="{ row }">{{
			formatLamports(row.original.amountLamports)
		}}</template>

		<template #signature-cell="{ row }">
			<a
				:href="`https://solscan.io/tx/${row.original.signature}`"
				target="_blank"
				rel="noopener noreferrer"
				class="hover:text-primary"
			>
				{{ shortAddress(row.original.signature) }}
			</a>
		</template>
	</UTable>
</template>
