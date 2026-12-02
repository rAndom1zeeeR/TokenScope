<script setup lang="ts">
import type { TableColumn } from '@nuxt/ui'
import type { WalletPosition } from '#shared/types/ledger'

interface Props {
	rows: WalletPosition[]
}

defineProps<Props>()

const right = { class: { th: 'text-right', td: 'text-right' } }

const columns: TableColumn<WalletPosition>[] = [
	{ accessorKey: 'token', header: 'Token', enableSorting: false },
	{ accessorKey: 'volumeLamports', header: 'Volume', enableSorting: false, meta: right },
	{ accessorKey: 'realizedLamports', header: 'Realized', enableSorting: false, meta: right },
	{ accessorKey: 'unrealizedLamports', header: 'Unrealized', enableSorting: false, meta: right },
	{ accessorKey: 'balanceToken', header: 'Balance', enableSorting: false, meta: right },
	{ accessorKey: 'tradeCount', header: 'Trades', enableSorting: false, meta: right },
	{ accessorKey: 'lastTs', header: 'Last trade', enableSorting: false },
]
</script>

<template>
	<UTable
		:data="rows"
		:columns="columns"
		class="rounded-xl border border-default"
		:ui="{ th: 'text-xs font-normal text-muted', td: 'font-mono text-sm' }"
	>
		<template #token-cell="{ row }">
			<NuxtLink :to="`/tokens/${row.original.token}`" class="hover:text-primary">
				{{ shortAddress(row.original.token) }}
			</NuxtLink>
		</template>

		<template #volumeLamports-cell="{ row }">{{
			formatLamports(row.original.volumeLamports)
		}}</template>

		<template #realizedLamports-cell="{ row }">{{
			formatSignedLamports(row.original.realizedLamports)
		}}</template>

		<template #unrealizedLamports-cell="{ row }">{{
			formatSignedLamports(row.original.unrealizedLamports)
		}}</template>

		<template #balanceToken-cell="{ row }">
			{{ formatRawTokenAmount(row.original.balanceToken, row.original.decimals) }}
		</template>

		<template #lastTs-cell="{ row }">{{ formatDateTime(row.original.lastTs) }}</template>
	</UTable>
</template>
