<script setup lang="ts">
import type { TokenResponse } from '#shared/types/token'

interface Props {
	token: TokenResponse
}

const props = defineProps<Props>()

const isScaled = computed(() => props.token.flags.includes('scaled-ui-amount'))
const supplyLabel = computed(() =>
	isScaled.value ? props.token.supply : formatTokenAmount(props.token.supply, props.token.decimals),
)
const royaltyLabel = computed(() =>
	props.token.royalty ? formatBasisPoints(props.token.royalty.bps) : '—',
)
const verifiedCreators = computed(
	() => props.token.royalty?.creators.filter((creator) => creator.verified).length ?? 0,
)
</script>

<template>
	<TokensCard title="Facts" hint="Read from the mint account">
		<dl class="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
			<dt class="text-muted">Decimals</dt>
			<dd class="font-mono tabular-nums">{{ token.decimals }}</dd>

			<dt class="text-muted">Total supply</dt>
			<dd>
				<span class="font-mono tabular-nums">{{ supplyLabel }}</span>
				<span v-if="isScaled" class="block text-xs text-warning">
					Raw {{ token.supply }}. Balances are scaled, so supply is shown unscaled.
				</span>
			</dd>

			<dt class="text-muted">Mint authority</dt>
			<dd>
				<span v-if="token.mintAuthority" class="font-mono break-all text-xs">
					{{ token.mintAuthority }}
				</span>
				<span v-else class="text-success">Revoked, supply is fixed</span>
			</dd>

			<dt class="text-muted">Freeze authority</dt>
			<dd>
				<span v-if="token.freezeAuthority" class="font-mono break-all text-xs">
					{{ token.freezeAuthority }}
				</span>
				<span v-else class="text-success">None, wallets cannot be frozen</span>
			</dd>

			<dt class="text-muted">Royalty</dt>
			<dd>
				{{ royaltyLabel }}
				<span v-if="token.royalty" class="text-muted">
					· {{ token.royalty.creators.length }} creators, {{ verifiedCreators }} verified
				</span>
			</dd>
		</dl>
	</TokensCard>
</template>
