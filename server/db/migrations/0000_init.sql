CREATE TABLE "indexer_cursor" (
	"token" text PRIMARY KEY NOT NULL,
	"last_signature" text,
	"last_slot" bigint,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "pnl_points" (
	"token" text NOT NULL,
	"wallet" text NOT NULL,
	"signature" text NOT NULL,
	"slot" bigint NOT NULL,
	"ts" timestamp with time zone NOT NULL,
	"balance_token" numeric NOT NULL,
	"realized_lamports" numeric NOT NULL,
	"unrealized_lamports" numeric NOT NULL,
	CONSTRAINT "pnl_points_token_wallet_signature_pk" PRIMARY KEY("token","wallet","signature")
);
--> statement-breakpoint
CREATE TABLE "swaps" (
	"signature" text PRIMARY KEY NOT NULL,
	"token" text NOT NULL,
	"wallet" text NOT NULL,
	"side" text NOT NULL,
	"amount_token" numeric NOT NULL,
	"amount_lamports" numeric NOT NULL,
	"slot" bigint NOT NULL,
	"ts" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "trader_positions" (
	"token" text NOT NULL,
	"wallet" text NOT NULL,
	"balance_token" numeric NOT NULL,
	"cost_basis_lamports" numeric NOT NULL,
	"realized_lamports" numeric NOT NULL,
	"unrealized_lamports" numeric NOT NULL,
	"volume_lamports" numeric NOT NULL,
	"trade_count" integer NOT NULL,
	"last_ts" timestamp with time zone NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "trader_positions_token_wallet_pk" PRIMARY KEY("token","wallet")
);
--> statement-breakpoint
CREATE TABLE "transfers" (
	"signature" text NOT NULL,
	"ordinal" integer NOT NULL,
	"token" text NOT NULL,
	"from_wallet" text NOT NULL,
	"to_wallet" text NOT NULL,
	"amount_token" numeric NOT NULL,
	"slot" bigint NOT NULL,
	"ts" timestamp with time zone NOT NULL,
	CONSTRAINT "transfers_signature_ordinal_pk" PRIMARY KEY("signature","ordinal")
);
--> statement-breakpoint
CREATE TABLE "watched_tokens" (
	"address" text PRIMARY KEY NOT NULL,
	"first_viewed_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_viewed_at" timestamp with time zone DEFAULT now() NOT NULL,
	"minted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE INDEX "pnl_points_wallet_token_ts" ON "pnl_points" USING btree ("wallet","token","ts");--> statement-breakpoint
CREATE INDEX "swaps_token_ts" ON "swaps" USING btree ("token","ts");--> statement-breakpoint
CREATE INDEX "swaps_wallet_ts" ON "swaps" USING btree ("wallet","ts");--> statement-breakpoint
CREATE INDEX "trader_positions_token_volume" ON "trader_positions" USING btree ("token","volume_lamports");--> statement-breakpoint
CREATE INDEX "transfers_token_ts" ON "transfers" USING btree ("token","ts");--> statement-breakpoint
CREATE INDEX "transfers_from_ts" ON "transfers" USING btree ("from_wallet","ts");--> statement-breakpoint
CREATE INDEX "transfers_to_ts" ON "transfers" USING btree ("to_wallet","ts");