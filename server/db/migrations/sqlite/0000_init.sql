CREATE TABLE `indexer_cursor` (
	`token` text PRIMARY KEY NOT NULL,
	`last_signature` text,
	`last_slot` integer,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `pnl_points` (
	`token` text NOT NULL,
	`wallet` text NOT NULL,
	`signature` text NOT NULL,
	`slot` integer NOT NULL,
	`ts` integer NOT NULL,
	`balance_token` text NOT NULL,
	`realized_lamports` text NOT NULL,
	`unrealized_lamports` text NOT NULL,
	PRIMARY KEY(`token`, `wallet`, `signature`)
);
--> statement-breakpoint
CREATE INDEX `pnl_points_wallet_token_ts` ON `pnl_points` (`wallet`,`token`,`ts`);--> statement-breakpoint
CREATE TABLE `swaps` (
	`signature` text PRIMARY KEY NOT NULL,
	`token` text NOT NULL,
	`wallet` text NOT NULL,
	`side` text NOT NULL,
	`amount_token` text NOT NULL,
	`amount_lamports` text NOT NULL,
	`slot` integer NOT NULL,
	`ts` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `swaps_token_ts` ON `swaps` (`token`,`ts`);--> statement-breakpoint
CREATE INDEX `swaps_wallet_ts` ON `swaps` (`wallet`,`ts`);--> statement-breakpoint
CREATE TABLE `trader_positions` (
	`token` text NOT NULL,
	`wallet` text NOT NULL,
	`balance_token` text NOT NULL,
	`cost_basis_lamports` text NOT NULL,
	`realized_lamports` text NOT NULL,
	`unrealized_lamports` text NOT NULL,
	`volume_lamports` text NOT NULL,
	`trade_count` integer NOT NULL,
	`last_ts` integer NOT NULL,
	`updated_at` integer NOT NULL,
	PRIMARY KEY(`token`, `wallet`)
);
--> statement-breakpoint
CREATE INDEX `trader_positions_token_volume` ON `trader_positions` (`token`,`volume_lamports`);--> statement-breakpoint
CREATE TABLE `transfers` (
	`signature` text NOT NULL,
	`ordinal` integer NOT NULL,
	`token` text NOT NULL,
	`from_wallet` text NOT NULL,
	`to_wallet` text NOT NULL,
	`amount_token` text NOT NULL,
	`slot` integer NOT NULL,
	`ts` integer NOT NULL,
	PRIMARY KEY(`signature`, `ordinal`)
);
--> statement-breakpoint
CREATE INDEX `transfers_token_ts` ON `transfers` (`token`,`ts`);--> statement-breakpoint
CREATE INDEX `transfers_from_ts` ON `transfers` (`from_wallet`,`ts`);--> statement-breakpoint
CREATE INDEX `transfers_to_ts` ON `transfers` (`to_wallet`,`ts`);--> statement-breakpoint
CREATE TABLE `watched_tokens` (
	`address` text PRIMARY KEY NOT NULL,
	`first_viewed_at` integer NOT NULL,
	`last_viewed_at` integer NOT NULL,
	`minted_at` integer,
	`name` text,
	`symbol` text
);
