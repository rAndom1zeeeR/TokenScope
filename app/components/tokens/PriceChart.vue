<script setup lang="ts">
import {
	CandlestickSeries,
	createChart,
	createSeriesMarkers,
	type IChartApi,
	type ISeriesApi,
	type ISeriesMarkersPluginApi,
	type UTCTimestamp,
} from 'lightweight-charts'
import type { Candle, TradeMarker } from '#shared/types/chart'

interface Props {
	candles: Candle[]
	markers: TradeMarker[]
}

const props = defineProps<Props>()

const container = ref<HTMLElement | null>(null)
const { width } = useElementWidth(container)

// Экземпляр графика не в реактивном ref: глубокий прокси ломает внутренности библиотеки
const chart = shallowRef<IChartApi | null>(null)
const candleSeries = shallowRef<ISeriesApi<'Candlestick'> | null>(null)
const markersApi = shallowRef<ISeriesMarkersPluginApi<UTCTimestamp> | null>(null)

const toCandleData = (candles: Candle[]) =>
	candles.map((candle) => ({ ...candle, time: candle.time as UTCTimestamp }))

/** Точность шкалы от величины цены: у мем-токенов цена 1e-8 SOL, и обычная шкала покажет `0.00`. */
const priceFormatFor = (candles: Candle[]) => {
	const lastClose = candles.at(-1)?.close ?? 0
	const precision =
		lastClose > 0 ? Math.min(12, Math.max(2, Math.ceil(-Math.log10(lastClose)) + 3)) : 2
	return { type: 'price' as const, precision, minMove: 10 ** -precision }
}

const toSeriesMarkers = (markers: TradeMarker[]) =>
	markers.map((marker) => ({
		time: marker.time as UTCTimestamp,
		position: marker.side === 'buy' ? ('belowBar' as const) : ('aboveBar' as const),
		shape: marker.side === 'buy' ? ('arrowUp' as const) : ('arrowDown' as const),
		color: marker.side === 'buy' ? '#22c55e' : '#ef4444',
	}))

onMounted(() => {
	if (!container.value) return

	const instance = createChart(container.value, chartOptions(width.value))
	const series = instance.addSeries(CandlestickSeries, {
		upColor: '#22c55e',
		downColor: '#ef4444',
		borderVisible: false,
		wickUpColor: '#22c55e',
		wickDownColor: '#ef4444',
	})

	chart.value = instance
	candleSeries.value = series
	markersApi.value = createSeriesMarkers(series, toSeriesMarkers(props.markers))
	series.applyOptions({ priceFormat: priceFormatFor(props.candles) })
	series.setData(toCandleData(props.candles))
	instance.timeScale().fitContent()
})

onBeforeUnmount(() => {
	chart.value?.remove()
	chart.value = null
	candleSeries.value = null
	markersApi.value = null
})

watch(width, (nextWidth) => {
	if (nextWidth > 0) chart.value?.applyOptions({ width: nextWidth })
})

watch(
	() => props.candles,
	(candles) => {
		candleSeries.value?.applyOptions({ priceFormat: priceFormatFor(candles) })
		candleSeries.value?.setData(toCandleData(candles))
		chart.value?.timeScale().fitContent()
	},
)

watch(
	() => props.markers,
	(markers) => markersApi.value?.setMarkers(toSeriesMarkers(markers)),
)
</script>

<template>
	<div ref="container" class="h-72 w-full" />
</template>
