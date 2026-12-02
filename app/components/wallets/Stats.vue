<script setup lang="ts">
import type { WalletSummary } from '#shared/types/ledger'

interface Props {
	summary: WalletSummary
}

const props = defineProps<Props>()

const stats = computed(() => [
	{ label: 'Volume', value: formatLamports(props.summary.volumeLamports) },
	{ label: 'Realized PnL', value: formatSignedLamports(props.summary.realizedLamports) },
	{ label: 'Unrealized PnL', value: formatSignedLamports(props.summary.unrealizedLamports) },
	{ label: 'Trades', value: String(props.summary.tradeCount) },
	{ label: 'Tokens', value: String(props.summary.tokenCount) },
])
</script>

<template>
	<dl class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
		<div v-for="stat in stats" :key="stat.label" class="rounded-xl border border-default p-4">
			<dt class="text-xs text-muted">{{ stat.label }}</dt>
			<dd class="mt-1 font-mono text-sm break-all">{{ stat.value }}</dd>
		</div>
	</dl>
</template>
