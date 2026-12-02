<script setup lang="ts">
import type { NavigationMenuItem } from '@nuxt/ui'

interface RouteTab {
	label: string
	icon: string
	to: string
}

interface Props {
	tabs: RouteTab[]
}

const props = defineProps<Props>()

const route = useRoute()

const items = computed<NavigationMenuItem[]>(() =>
	props.tabs.map((tab) => ({ ...tab, active: route.path === tab.to })),
)
</script>

<template>
	<div class="-mx-2.5 overflow-x-auto">
		<UNavigationMenu
			:items="items"
			:ui="{ link: 'w-auto shrink-0', linkLabel: 'overflow-visible text-clip' }"
		/>
	</div>
</template>
