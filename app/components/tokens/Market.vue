<script setup lang="ts">
import type { TokenMarket } from '#shared/types/token'

interface Props {
	market: TokenMarket
}

defineProps<Props>()

const isEmpty = (market: TokenMarket) =>
	market.volume24h == null && market.liquidityUsd == null && market.fdv == null
</script>

<template>
	<TokensCard title="Market" hint="DexScreener, best pool by liquidity">
		<dl class="grid grid-cols-3 gap-4">
			<div class="flex flex-col gap-1">
				<dt class="text-xs text-muted">Volume 24h</dt>
				<dd class="font-mono tabular-nums">{{ formatCompactUsd(market.volume24h) }}</dd>
			</div>
			<div class="flex flex-col gap-1">
				<dt class="text-xs text-muted">Liquidity</dt>
				<dd class="font-mono tabular-nums">{{ formatCompactUsd(market.liquidityUsd) }}</dd>
			</div>
			<div class="flex flex-col gap-1">
				<dt class="text-xs text-muted">FDV</dt>
				<dd class="font-mono tabular-nums">{{ formatCompactUsd(market.fdv) }}</dd>
			</div>
		</dl>
		<p v-if="isEmpty(market)" class="text-xs text-dimmed">
			Market data is unavailable right now. The price above still comes from Jupiter.
		</p>
	</TokensCard>
</template>
