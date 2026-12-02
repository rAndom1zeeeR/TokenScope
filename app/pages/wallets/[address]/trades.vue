<script setup lang="ts">
import type { WalletTrade } from '#shared/types/ledger'

const PAGE_SIZE = 25

const route = useRoute()
const address = computed(() => String(route.params.address))

const { page, setPage } = useRoutePage()

const { data, error, isPending, isError, refetch } = usePageQuery<WalletTrade>(
	'wallet-trades',
	() => `/api/wallets/${address.value}/trades`,
	() => ({ page: page.value, limit: PAGE_SIZE }),
)

const isEmpty = computed(() => !isPending.value && !isError.value && !data.value?.total)
</script>

<template>
	<DataState
		:is-pending="isPending"
		:is-error="isError"
		:is-empty="isEmpty"
		:error-message="describeApiError(error)"
		empty-title="No trades yet"
		empty-description="Trades of this wallet on the tokens we index appear here."
		@retry="refetch()"
	>
		<WalletsTradesTable :rows="data?.items ?? []" />
		<ListPagination
			:page="page"
			:limit="PAGE_SIZE"
			:total="data?.total ?? 0"
			@update:page="setPage"
		/>
	</DataState>
</template>
