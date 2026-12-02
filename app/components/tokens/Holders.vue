<script setup lang="ts">
import type { TableColumn } from '@nuxt/ui'
import type { TokenResponse } from '#shared/types/token'

interface Props {
	token: TokenResponse
}

interface HolderRow {
	rank: number
	owner: string
	balance: string
	share: string
}

const props = defineProps<Props>()

const isScaled = computed(() => props.token.flags.includes('scaled-ui-amount'))

const rows = computed<HolderRow[]>(() =>
	props.token.holders.map((holder, index) => ({
		rank: index + 1,
		owner: holder.address,
		balance: formatTokenAmount(holder.amount, props.token.decimals),
		// У scaled-ui-amount доля от raw supply врёт, поэтому не считаем
		share: isScaled.value ? '—' : formatShare(holder.amount, props.token.supply),
	})),
)

const columns: TableColumn<HolderRow>[] = [
	{ accessorKey: 'rank', header: '#' },
	{ accessorKey: 'owner', header: 'Owner' },
	{
		accessorKey: 'balance',
		header: 'Balance',
		meta: { class: { th: 'text-right', td: 'text-right' } },
	},
	{
		accessorKey: 'share',
		header: 'Share',
		meta: { class: { th: 'text-right', td: 'text-right' } },
	},
]
</script>

<template>
	<TokensCard
		title="Top holders"
		hint="Top 20 by balance. The full holder count appears after indexing."
	>
		<p v-if="!rows.length" class="text-sm text-muted">
			Holder list is unavailable right now. The RPC may be rate-limiting this request.
		</p>
		<UTable
			v-else
			:data="rows"
			:columns="columns"
			class="rounded-lg border border-default"
			:ui="{ th: 'text-xs uppercase font-normal text-muted', td: 'font-mono text-sm' }"
		>
			<template #owner-cell="{ row }">
				<NuxtLink :to="`/wallets/${row.original.owner}`" class="hover:text-primary">
					{{ formatShortAddress(row.original.owner) }}
				</NuxtLink>
			</template>
		</UTable>
	</TokensCard>
</template>
