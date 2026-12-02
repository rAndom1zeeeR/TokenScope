<script setup lang="ts">
import type { TableColumn } from '@nuxt/ui'
import type { HomeToken } from '#shared/types/ledger'

const { data, error, isPending, isError, refetch } = usePageQuery<HomeToken>('home', '/api/home')

const isEmpty = computed(() => !isPending.value && !isError.value && !data.value?.total)

const rightAligned = { class: { th: 'text-right', td: 'text-right' } }

const columns: TableColumn<HomeToken>[] = [
	{ accessorKey: 'name', header: 'Token', enableSorting: false },
	{ accessorKey: 'price', header: 'Price', enableSorting: false, meta: rightAligned },
	{ accessorKey: 'change24h', header: '24h', enableSorting: false, meta: rightAligned },
	{ accessorKey: 'lastViewedAt', header: 'Last viewed', enableSorting: false },
]

const tokenTitle = (token: HomeToken) => token.name ?? token.symbol ?? shortAddress(token.address)

const tokenSubtitle = (token: HomeToken) => {
	if (token.name && token.symbol) return `${token.symbol} · ${shortAddress(token.address)}`
	if (token.name || token.symbol) return shortAddress(token.address)
	return null
}
</script>

<template>
	<section class="mb-12">
		<div class="mb-3 flex items-baseline justify-between">
			<h2 class="font-semibold">Recently analyzed</h2>
			<span class="text-xs text-muted">Tokens viewed on this instance</span>
		</div>

		<DataState
			:is-pending="isPending"
			:is-error="isError"
			:is-empty="isEmpty"
			:error-message="describeApiError(error)"
			empty-title="No tokens analyzed yet"
			empty-description="Paste a mint address above to open its card. It appears here after the first view."
			@retry="refetch()"
		>
			<UTable
				:data="data?.items ?? []"
				:columns="columns"
				class="rounded-xl border border-default"
				:ui="{ th: 'text-xs font-normal text-muted', td: 'font-mono text-sm' }"
			>
				<template #name-cell="{ row }">
					<NuxtLink
						:to="`/tokens/${row.original.address}`"
						class="flex items-center gap-3 font-sans"
					>
						<UAvatar :text="tokenTitle(row.original)[0]" size="md" />
						<div class="leading-tight">
							<p class="font-medium">{{ tokenTitle(row.original) }}</p>
							<p v-if="tokenSubtitle(row.original)" class="font-mono text-xs text-dimmed">
								{{ tokenSubtitle(row.original) }}
							</p>
						</div>
					</NuxtLink>
				</template>

				<template #price-cell="{ row }">{{ formatUsd(row.original.price) }}</template>

				<template #change24h-cell="{ row }">
					<span :class="(row.original.change24h ?? 0) >= 0 ? 'text-success' : 'text-error'">
						{{ formatChange(row.original.change24h) }}
					</span>
				</template>

				<template #lastViewedAt-cell="{ row }">{{
					formatDateTime(row.original.lastViewedAt)
				}}</template>
			</UTable>
		</DataState>
	</section>
</template>
