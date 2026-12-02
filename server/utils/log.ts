/**
 * Текст ошибки для лога: имя и сообщение без стека. URL в сообщении сводим к origin,
 * потому что в путях RPC-провайдеров лежат ключи.
 */
export const describeError = (error: unknown): string => {
	const text = error instanceof Error ? `${error.name}: ${error.message}` : String(error)
	return text.replace(/https?:\/\/[^\s"'`)]+/g, (url) => {
		try {
			return new URL(url).origin
		} catch {
			return '[url]'
		}
	})
}
