import {
	bigint,
	index,
	integer,
	numeric,
	pgTable,
	primaryKey,
	text,
	timestamp,
} from 'drizzle-orm/pg-core'

// Суммы токена хранятся в минимальных единицах (raw), лампорты в SOL не переводятся.
// Деньги и суммы — numeric: float здесь теряет точность на больших значениях.

export const swaps = pgTable(
	'swaps',
	{
		signature: text('signature').primaryKey(),
		token: text('token').notNull(),
		wallet: text('wallet').notNull(),
		side: text('side', { enum: ['buy', 'sell'] }).notNull(),
		amountToken: numeric('amount_token').notNull(),
		amountLamports: numeric('amount_lamports').notNull(),
		slot: bigint('slot', { mode: 'number' }).notNull(),
		ts: timestamp('ts', { withTimezone: true }).notNull(),
	},
	(table) => [
		index('swaps_token_ts').on(table.token, table.ts),
		index('swaps_wallet_ts').on(table.wallet, table.ts),
	],
)

export const transfers = pgTable(
	'transfers',
	{
		signature: text('signature').notNull(),
		ordinal: integer('ordinal').notNull(),
		token: text('token').notNull(),
		fromWallet: text('from_wallet').notNull(),
		toWallet: text('to_wallet').notNull(),
		amountToken: numeric('amount_token').notNull(),
		slot: bigint('slot', { mode: 'number' }).notNull(),
		ts: timestamp('ts', { withTimezone: true }).notNull(),
	},
	(table) => [
		primaryKey({ columns: [table.signature, table.ordinal] }),
		index('transfers_token_ts').on(table.token, table.ts),
		index('transfers_from_ts').on(table.fromWallet, table.ts),
		index('transfers_to_ts').on(table.toWallet, table.ts),
	],
)

export const traderPositions = pgTable(
	'trader_positions',
	{
		token: text('token').notNull(),
		wallet: text('wallet').notNull(),
		balanceToken: numeric('balance_token').notNull(),
		costBasisLamports: numeric('cost_basis_lamports').notNull(),
		realizedLamports: numeric('realized_lamports').notNull(),
		unrealizedLamports: numeric('unrealized_lamports').notNull(),
		volumeLamports: numeric('volume_lamports').notNull(),
		tradeCount: integer('trade_count').notNull(),
		lastTs: timestamp('last_ts', { withTimezone: true }).notNull(),
		updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
	},
	(table) => [
		primaryKey({ columns: [table.token, table.wallet] }),
		index('trader_positions_token_volume').on(table.token, table.volumeLamports),
	],
)

export const pnlPoints = pgTable(
	'pnl_points',
	{
		token: text('token').notNull(),
		wallet: text('wallet').notNull(),
		signature: text('signature').notNull(),
		slot: bigint('slot', { mode: 'number' }).notNull(),
		ts: timestamp('ts', { withTimezone: true }).notNull(),
		balanceToken: numeric('balance_token').notNull(),
		realizedLamports: numeric('realized_lamports').notNull(),
		unrealizedLamports: numeric('unrealized_lamports').notNull(),
	},
	(table) => [
		primaryKey({ columns: [table.token, table.wallet, table.signature] }),
		index('pnl_points_wallet_token_ts').on(table.wallet, table.token, table.ts),
	],
)

export const indexerCursor = pgTable('indexer_cursor', {
	token: text('token').primaryKey(),
	lastSignature: text('last_signature'),
	lastSlot: bigint('last_slot', { mode: 'number' }),
	updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

export const watchedTokens = pgTable('watched_tokens', {
	address: text('address').primaryKey(),
	firstViewedAt: timestamp('first_viewed_at', { withTimezone: true }).notNull().defaultNow(),
	lastViewedAt: timestamp('last_viewed_at', { withTimezone: true }).notNull().defaultNow(),
	mintedAt: timestamp('minted_at', { withTimezone: true }),
	name: text('name'),
	symbol: text('symbol'),
})
