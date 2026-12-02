import { ColorType, type ChartOptions, type DeepPartial } from 'lightweight-charts'

export const CHART_HEIGHT = 288

/** Общие опции графиков: прозрачный фон под тему сайта, сетка в тон границам карточек. */
export const chartOptions = (width: number): DeepPartial<ChartOptions> => ({
	width,
	height: CHART_HEIGHT,
	layout: {
		background: { type: ColorType.Solid, color: 'transparent' },
		textColor: '#a1a1aa',
	},
	grid: {
		vertLines: { color: '#27272a' },
		horzLines: { color: '#27272a' },
	},
	timeScale: { timeVisible: true, secondsVisible: false, borderVisible: false },
	rightPriceScale: { borderVisible: false },
	crosshair: { mode: 0 },
})
