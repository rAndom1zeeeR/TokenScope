<script setup lang="ts">
import type { TokenResponse } from '#shared/types/token'

interface Props {
	token: TokenResponse
}

const props = defineProps<Props>()

const linkItems = computed(() =>
	[
		{ key: 'website', label: 'Website', icon: 'i-lucide-globe', href: props.token.links.website },
		{
			key: 'twitter',
			label: 'X / Twitter',
			icon: 'i-lucide-link',
			href: props.token.links.twitter,
		},
		{ key: 'telegram', label: 'Telegram', icon: 'i-lucide-link', href: props.token.links.telegram },
	].filter((item) => item.href),
)
</script>

<template>
	<TokensCard title="About">
		<p v-if="token.description" class="text-sm text-muted whitespace-pre-line">
			{{ token.description }}
		</p>
		<p v-else class="text-sm text-dimmed">No description in the token metadata.</p>

		<div v-if="linkItems.length" class="flex flex-wrap gap-2">
			<UButton
				v-for="item in linkItems"
				:key="item.key"
				:to="item.href!"
				target="_blank"
				rel="noopener noreferrer nofollow"
				:icon="item.icon"
				color="neutral"
				variant="outline"
				size="sm"
			>
				{{ item.label }}
			</UButton>
		</div>
	</TokensCard>
</template>
