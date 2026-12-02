<script setup lang="ts">
import type { WalletPosition, WalletSummary } from '#shared/types/ledger'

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
