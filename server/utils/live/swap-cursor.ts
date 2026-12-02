import type { LiveSwap } from '#shared/types/live'

export interface SwapCursorState {
	/** Слот, с которого читаем следующий раз. Свопы ниже него уже не запрашиваем. */
	cursorSlot: number
	/** Подписи свопов на слоте `cursorSlot`, уже отданные клиенту: защита от дублей. */
	seen: ReadonlySet<string>
}

/**
 * Какие свопы из выборки ещё не отдавали клиенту и каким станет курсор.
 * Выборка берётся от `cursorSlot`, поэтому поздние свопы того же слота не теряются:
 * их подписи не попали в `seen`, и они уйдут в `fresh`.
 */
export const nextSwapCursor = (
	rows: LiveSwap[],
	state: SwapCursorState,
): SwapCursorState & { fresh: LiveSwap[] } => {
	const fresh = rows.filter((row) => !state.seen.has(row.signature))
	const cursorSlot = rows.reduce((max, row) => Math.max(max, row.slot), state.cursorSlot)
	const seen = new Set(rows.filter((row) => row.slot === cursorSlot).map((row) => row.signature))
	return { cursorSlot, seen, fresh }
}
