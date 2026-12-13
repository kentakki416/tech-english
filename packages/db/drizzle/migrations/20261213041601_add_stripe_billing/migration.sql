CREATE TABLE "stripe_customers" (
	"id" serial PRIMARY KEY,
	"stripe_customer_id" text NOT NULL,
	"trial_used_at" timestamp(3),
	"user_id" integer NOT NULL,
	"created_at" timestamp(3) DEFAULT now() NOT NULL,
	"updated_at" timestamp(3) NOT NULL
);
--> statement-breakpoint
CREATE TABLE "stripe_webhook_events" (
	"id" serial PRIMARY KEY,
	"event_id" text NOT NULL,
	"event_type" text NOT NULL,
	"processed_at" timestamp(3) NOT NULL
);
--> statement-breakpoint
ALTER TABLE "user_plan_changes" DROP CONSTRAINT "user_plan_changes_user_id_fkey";--> statement-breakpoint
ALTER TABLE "user_subscriptions" ADD COLUMN "cancel_at_period_end" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "user_subscriptions" ADD COLUMN "status" text DEFAULT 'active' NOT NULL;--> statement-breakpoint
ALTER TABLE "user_subscriptions" ADD COLUMN "stripe_subscription_id" text;--> statement-breakpoint
ALTER TABLE "user_subscriptions" ADD COLUMN "trial_ends_at" timestamp(3);--> statement-breakpoint
CREATE UNIQUE INDEX "stripe_customers_user_id_key" ON "stripe_customers" ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "stripe_customers_stripe_customer_id_key" ON "stripe_customers" ("stripe_customer_id");--> statement-breakpoint
CREATE UNIQUE INDEX "stripe_webhook_events_event_id_key" ON "stripe_webhook_events" ("event_id");--> statement-breakpoint
CREATE UNIQUE INDEX "user_subscriptions_stripe_subscription_id_key" ON "user_subscriptions" ("stripe_subscription_id");--> statement-breakpoint
ALTER TABLE "stripe_customers" ADD CONSTRAINT "stripe_customers_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "user_subscriptions" ADD CONSTRAINT "user_subscriptions_status_check" CHECK ("status" IN ('active', 'canceled', 'incomplete', 'incomplete_expired', 'past_due', 'paused', 'trialing', 'unpaid'));