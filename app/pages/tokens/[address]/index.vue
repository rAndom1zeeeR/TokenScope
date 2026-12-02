<script setup lang="ts">
import type { TokenTrader } from '#shared/types/ledger'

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
</script>

<template>
	<DataState
		:is-pending="isPending"
		:is-error="isError"
		:is-empty="isEmpty"
		:error-message="describeApiError(error)"
		empty-title="No traders yet"
		empty-description="Traders appear once the indexer has processed this token's bonding-curve trades."
		@retry="refetch()"
	>
		<TokensTradersTable v-model:sorting="sorting" :rows="data?.items ?? []" :decimals="decimals" />
		<ListPagination
			:page="page"
			:limit="PAGE_SIZE"
			:total="data?.total ?? 0"
			@update:page="setPage"
		/>
	</DataState>
</template>
