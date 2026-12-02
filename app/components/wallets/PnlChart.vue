<script setup lang="ts">
import {
	BaselineSeries,
	createChart,
	type IChartApi,
	type ISeriesApi,
	type UTCTimestamp,
} from 'lightweight-charts'
import type { PnlPoint } from '#shared/types/chart'

interface Props {
	points: PnlPoint[]
}

const props = defineProps<Props>()

const container = ref<HTMLElement | null>(null)
const { width } = useElementWidth(container)

const chart = shallowRef<IChartApi | null>(null)
const pnlSeries = shallowRef<ISeriesApi<'Baseline'> | null>(null)

const toPnlData = (points: PnlPoint[]) =>
	points.map((point) => ({ time: point.time as UTCTimestamp, value: point.value }))

onMounted(() => {
	if (!container.value) return

	const instance = createChart(container.value, chartOptions(width.value))
	const series = instance.addSeries(BaselineSeries, {
		baseValue: { type: 'price', price: 0 },
		topLineColor: '#22c55e',
		topFillColor1: 'rgba(34, 197, 94, 0.28)',
		topFillColor2: 'rgba(34, 197, 94, 0.02)',
		bottomLineColor: '#ef4444',
		bottomFillColor1: 'rgba(239, 68, 68, 0.02)',
		bottomFillColor2: 'rgba(239, 68, 68, 0.28)',
	})

	chart.value = instance
	pnlSeries.value = series
	series.setData(toPnlData(props.points))
	instance.timeScale().fitContent()
})

onBeforeUnmount(() => {
	chart.value?.remove()
	chart.value = null
	pnlSeries.value = null
})

watch(width, (nextWidth) => {
	if (nextWidth > 0) chart.value?.applyOptions({ width: nextWidth })
})

watch(
	() => props.points,
	(points) => {
		pnlSeries.value?.setData(toPnlData(points))
		chart.value?.timeScale().fitContent()
	},
)
</script>

<template>
	<div ref="container" class="h-72 w-full" />
</template>
