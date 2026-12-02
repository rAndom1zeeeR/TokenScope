<script setup lang="ts">
import type { WalletPosition, WalletSummary } from '#shared/types/ledger'
import type { PnlPoint } from '#shared/types/chart'

const PAGE_SIZE = 25

const route = useRoute()
const address = computed(() => String(route.params.address))

const {
	data: summary,
	error: summaryError,
	isPending: isSummaryPending,
	isError: isSummaryError,
	refetch: refetchSummary,
} = useApiQuery<WalletSummary>('wallet-summary', () => `/api/wallets/${address.value}`)

const {
	data: pnlPoints,
	error: pnlError,
	isPending: isPnlPending,
	isError: isPnlError,
	refetch: refetchPnl,
} = useApiQuery<PnlPoint[]>('wallet-pnl', () => `/api/wallets/${address.value}/pnl`)

const { page, setPage } = useRoutePage()

const {
	data: positions,
	error: positionsError,
	isPending: isPositionsPending,
	isError: isPositionsError,
	refetch: refetchPositions,
} = usePageQuery<WalletPosition>(
	'wallet-positions',
	() => `/api/wallets/${address.value}/positions`,
	() => ({ page: page.value, limit: PAGE_SIZE }),
)

const isPositionsEmpty = computed(
	() => !isPositionsPending.value && !isPositionsError.value && !positions.value?.total,
)
</script>

<template>
	<div class="flex flex-col gap-8">
		<DataState
			:is-pending="isSummaryPending"
			:is-error="isSummaryError"
			:is-empty="false"
			:error-message="describeApiError(summaryError)"
			empty-title=""
			empty-description=""
			@retry="refetchSummary()"
		>
			<WalletsStats v-if="summary" :summary="summary" />
		</DataState>

		<section class="flex flex-col gap-3">
			<h2 class="font-semibold">PnL over time</h2>
			<DataState
				:is-pending="isPnlPending"
				:is-error="isPnlError"
				:is-empty="!pnlPoints?.length"
				:error-message="describeApiError(pnlError)"
				empty-title="No PnL history yet"
				empty-description="The chart appears after the indexer records this wallet's trades."
				@retry="refetchPnl()"
			>
				<ClientOnly>
					<WalletsPnlChart :points="pnlPoints ?? []" />
					<template #fallback>
						<USkeleton class="h-72 rounded-xl" />
					</template>
				</ClientOnly>
			</DataState>
		</section>

		<section class="flex flex-col gap-3">
			<h2 class="font-semibold">Positions</h2>
			<DataState
				:is-pending="isPositionsPending"
				:is-error="isPositionsError"
				:is-empty="isPositionsEmpty"
				:error-message="describeApiError(positionsError)"
				empty-title="No positions yet"
				empty-description="This wallet has no indexed trades on the tokens we track."
				@retry="refetchPositions()"
			>
				<WalletsPositionsTable :rows="positions?.items ?? []" />
				<ListPagination
					:page="page"
					:limit="PAGE_SIZE"
					:total="positions?.total ?? 0"
					@update:page="setPage"
				/>
			</DataState>
		</section>
	</div>
</template>
