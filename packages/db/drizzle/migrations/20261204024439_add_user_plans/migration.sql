CREATE TABLE "user_plan_changes" (
	"id" serial PRIMARY KEY,
	"changed_at" timestamp(3) NOT NULL,
	"ends_at" timestamp(3),
	"from_plan" text NOT NULL,
	"reason" text,
	"source" text NOT NULL,
	"to_plan" text NOT NULL,
	"user_id" integer NOT NULL,
	"created_at" timestamp(3) DEFAULT now() NOT NULL,
	"updated_at" timestamp(3) NOT NULL,
	CONSTRAINT "user_plan_changes_ends_at_check" CHECK ("to_plan" <> 'free' OR "ends_at" IS NULL),
	CONSTRAINT "user_plan_changes_from_plan_check" CHECK ("from_plan" IN ('free', 'pro')),
	CONSTRAINT "user_plan_changes_source_check" CHECK ("source" IN ('manual', 'stripe')),
	CONSTRAINT "user_plan_changes_to_plan_check" CHECK ("to_plan" IN ('free', 'pro'))
);
--> statement-breakpoint
CREATE TABLE "user_subscriptions" (
	"id" serial PRIMARY KEY,
	"ends_at" timestamp(3),
	"note" text,
	"plan" text NOT NULL,
	"source" text NOT NULL,
	"starts_at" timestamp(3) NOT NULL,
	"user_id" integer NOT NULL,
	"created_at" timestamp(3) DEFAULT now() NOT NULL,
	"updated_at" timestamp(3) NOT NULL,
	CONSTRAINT "user_subscriptions_plan_check" CHECK ("plan" IN ('free', 'pro')),
	CONSTRAINT "user_subscriptions_source_check" CHECK ("source" IN ('manual', 'stripe')),
	CONSTRAINT "user_subscriptions_period_check" CHECK ("ends_at" IS NULL OR "ends_at" > "starts_at")
);
--> statement-breakpoint
CREATE INDEX "user_plan_changes_user_id_changed_at_idx" ON "user_plan_changes" ("user_id","changed_at");--> statement-breakpoint
CREATE UNIQUE INDEX "user_subscriptions_user_id_key" ON "user_subscriptions" ("user_id");--> statement-breakpoint
ALTER TABLE "user_plan_changes" ADD CONSTRAINT "user_plan_changes_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "user_subscriptions" ADD CONSTRAINT "user_subscriptions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;