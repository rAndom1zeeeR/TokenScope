<script setup lang="ts">
import type { TokenTrader } from '#shared/types/ledger'
import type { TokenCandles } from '#shared/types/chart'

const PAGE_SIZE = 25

const route = useRoute()
const address = computed(() => String(route.params.address))

const { data: lookup } = useTokenQuery(address)
const decimals = computed(() =>
	lookup.value?.status === 'ok' ? lookup.value.token.decimals : null,
)

const { page, sorting, sort, order, setPage } = useRouteList({ sort: 'volume', order: 'desc' })

const { data, error, isPending, isError, refetch } = usePageQuery<TokenTrader>(
	'token-traders',
	() => `/api/tokens/${address.value}/traders`,
	() => ({ page: page.value, limit: PAGE_SIZE, sort: sort.value, order: order.value }),
)

const isEmpty = computed(() => !isPending.value && !isError.value && !data.value?.total)

const {
	data: candles,
	error: candlesError,
	isPending: isCandlesPending,
	isError: isCandlesError,
	refetch: refetchCandles,
} = useApiQuery<TokenCandles>('token-candles', () => `/api/tokens/${address.value}/candles`)
</script>

<template>
	<div class="flex flex-col gap-8">
		<section class="flex flex-col gap-3">
			<h2 class="font-semibold">
				Price <span class="text-xs font-normal text-muted">lamports per token</span>
			</h2>
			<DataState
				:is-pending="isCandlesPending"
				:is-error="isCandlesError"
				:is-empty="!candles?.candles.length"
				:error-message="describeApiError(candlesError)"
				empty-title="No price history yet"
				empty-description="Candles are built from this token's indexed bonding-curve trades."
				@retry="refetchCandles()"
			>
				<ClientOnly>
					<TokensPriceChart :candles="candles?.candles ?? []" :markers="candles?.markers ?? []" />
					<template #fallback>
						<USkeleton class="h-72 rounded-xl" />
					</template>
				</ClientOnly>
			</DataState>
		</section>

		<TokensLiveTrades :address="address" :decimals="decimals" />

		<DataState
			:is-pending="isPending"
			:is-error="isError"
			:is-empty="isEmpty"
			:error-message="describeApiError(error)"
			empty-title="No traders yet"
			empty-description="Traders appear once the indexer has processed this token's bonding-curve trades."
			@retry="refetch()"
		>
			<TokensTradersTable
				v-model:sorting="sorting"
				:rows="data?.items ?? []"
				:decimals="decimals"
			/>
			<ListPagination
				:page="page"
				:limit="PAGE_SIZE"
				:total="data?.total ?? 0"
				@update:page="setPage"
			/>
		</DataState>
	</div>
</template>
