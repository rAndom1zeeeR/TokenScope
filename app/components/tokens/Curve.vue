<script setup lang="ts">
import type { TokenCurve } from '#shared/types/token'

interface Props {
	curve: TokenCurve
}

defineProps<Props>()
</script>

<template>
	<TokensCard title="pump.fun bonding curve" hint="On-chain curve state">
		<p v-if="curve.complete" class="text-sm text-muted">
			The curve is complete and the token trades on a pool now. The USD price above comes from
			Jupiter, not from the curve.
		</p>
		<dl class="grid grid-cols-2 gap-4">
			<div class="flex flex-col gap-1">
				<dt class="text-xs text-muted">Curve price</dt>
				<dd class="font-mono tabular-nums">
					{{ curve.complete ? '—' : formatSol(curve.priceSol) }}
				</dd>
			</div>
			<div class="flex flex-col gap-1">
				<dt class="text-xs text-muted">Liquidity on curve</dt>
				<dd class="font-mono tabular-nums">{{ formatSol(curve.liquiditySol) }}</dd>
			</div>
		</dl>
		<p v-if="curve.creator" class="text-xs text-dimmed">
			Creator
			<span class="font-mono">{{ formatShortAddress(curve.creator) }}</span>
		</p>
	</TokensCard>
</template>
