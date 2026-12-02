<script setup lang="ts">
import type { TokenFlag } from '#shared/types/token'

interface Props {
	flags: TokenFlag[]
}

defineProps<Props>()

const flagView: Record<TokenFlag, { label: string; hint: string; color: 'warning' | 'error' }> = {
	'transfer-fee': {
		label: 'Transfer fee',
		hint: 'Part of every transfer goes to the issuer',
		color: 'warning',
	},
	'transfer-hook': {
		label: 'Transfer hook',
		hint: 'Every transfer calls an external program',
		color: 'error',
	},
	'permanent-delegate': {
		label: 'Permanent delegate',
		hint: 'One address can burn or move anyone’s tokens',
		color: 'error',
	},
	closeable: {
		label: 'Closeable mint',
		hint: 'The mint account can be closed',
		color: 'warning',
	},
	'non-transferable': {
		label: 'Non-transferable',
		hint: 'Tokens cannot be sent between wallets',
		color: 'warning',
	},
	pausable: {
		label: 'Pausable',
		hint: 'The issuer can stop all transfers',
		color: 'warning',
	},
	'scaled-ui-amount': {
		label: 'Scaled UI amount',
		hint: 'Displayed amounts differ from raw / 10^decimals',
		color: 'warning',
	},
	'interest-bearing': {
		label: 'Interest-bearing',
		hint: 'Balances grow by an interest rate',
		color: 'warning',
	},
}
</script>

<template>
	<TokensCard title="Token-2022 extensions" hint="Mint-level flags">
		<p v-if="!flags.length" class="text-sm text-muted">
			No extensions that change transfers or supply.
		</p>
		<ul v-else class="flex flex-col gap-2">
			<li v-for="flag in flags" :key="flag" class="flex items-start gap-3 text-sm">
				<UBadge :color="flagView[flag].color" variant="subtle">
					{{ flagView[flag].label }}
				</UBadge>
				<span class="text-muted">{{ flagView[flag].hint }}</span>
			</li>
		</ul>
	</TokensCard>
</template>
