import { index, integer, primaryKey, sqliteTable, text } from 'drizzle-orm/sqlite-core'

// Суммы — text: у SQLite колонка NUMERIC превращает большие числа во float и теряет точность.
// Сортировка по этим колонкам идёт через numericSortKey (server/db/sort.ts), суммы считаются в bigint.
// Время — миллисекунды в integer, Drizzle отдаёт его как Date, как и раньше на Postgres.
// Схема Postgres лежит в server/db/postgres/schema.ts и должна совпадать по таблицам и колонкам (tests/db).

export const swaps = sqliteTable(
	'swaps',
	{
		signature: text('signature').primaryKey(),
		token: text('token').notNull(),
		wallet: text('wallet').notNull(),
		side: text('side', { enum: ['buy', 'sell'] }).notNull(),
		amountToken: text('amount_token').notNull(),
		amountLamports: text('amount_lamports').notNull(),
		slot: integer('slot').notNull(),
		ts: integer('ts', { mode: 'timestamp_ms' }).notNull(),
	},
	(table) => [
		index('swaps_token_ts').on(table.token, table.ts),
		index('swaps_wallet_ts').on(table.wallet, table.ts),
	],
)

export const transfers = sqliteTable(
	'transfers',
	{
		signature: text('signature').notNull(),
		ordinal: integer('ordinal').notNull(),
		token: text('token').notNull(),
		fromWallet: text('from_wallet').notNull(),
		toWallet: text('to_wallet').notNull(),
		amountToken: text('amount_token').notNull(),
		slot: integer('slot').notNull(),
		ts: integer('ts', { mode: 'timestamp_ms' }).notNull(),
	},
	(table) => [
		primaryKey({ columns: [table.signature, table.ordinal] }),
		index('transfers_token_ts').on(table.token, table.ts),
		index('transfers_from_ts').on(table.fromWallet, table.ts),
		index('transfers_to_ts').on(table.toWallet, table.ts),
	],
)

export const traderPositions = sqliteTable(
	'trader_positions',
	{
		token: text('token').notNull(),
		wallet: text('wallet').notNull(),
		balanceToken: text('balance_token').notNull(),
		costBasisLamports: text('cost_basis_lamports').notNull(),
		realizedLamports: text('realized_lamports').notNull(),
		unrealizedLamports: text('unrealized_lamports').notNull(),
		volumeLamports: text('volume_lamports').notNull(),
		tradeCount: integer('trade_count').notNull(),
		lastTs: integer('last_ts', { mode: 'timestamp_ms' }).notNull(),
		updatedAt: integer('updated_at', { mode: 'timestamp_ms' })
			.notNull()
			.$defaultFn(() => new Date()),
	},
	(table) => [
		primaryKey({ columns: [table.token, table.wallet] }),
		index('trader_positions_token_volume').on(table.token, table.volumeLamports),
	],
)

export const pnlPoints = sqliteTable(
	'pnl_points',
	{
		token: text('token').notNull(),
		wallet: text('wallet').notNull(),
		signature: text('signature').notNull(),
		slot: integer('slot').notNull(),
		ts: integer('ts', { mode: 'timestamp_ms' }).notNull(),
		balanceToken: text('balance_token').notNull(),
		realizedLamports: text('realized_lamports').notNull(),
		unrealizedLamports: text('unrealized_lamports').notNull(),
	},
	(table) => [
		primaryKey({ columns: [table.token, table.wallet, table.signature] }),
		index('pnl_points_wallet_token_ts').on(table.wallet, table.token, table.ts),
	],
)

export const indexerCursor = sqliteTable('indexer_cursor', {
	token: text('token').primaryKey(),
	lastSignature: text('last_signature'),
	lastSlot: integer('last_slot'),
	updatedAt: integer('updated_at', { mode: 'timestamp_ms' })
		.notNull()
		.$defaultFn(() => new Date()),
})

export const watchedTokens = sqliteTable('watched_tokens', {
	address: text('address').primaryKey(),
	firstViewedAt: integer('first_viewed_at', { mode: 'timestamp_ms' })
		.notNull()
		.$defaultFn(() => new Date()),
	lastViewedAt: integer('last_viewed_at', { mode: 'timestamp_ms' })
		.notNull()
		.$defaultFn(() => new Date()),
	mintedAt: integer('minted_at', { mode: 'timestamp_ms' }),
	name: text('name'),
	symbol: text('symbol'),
})
