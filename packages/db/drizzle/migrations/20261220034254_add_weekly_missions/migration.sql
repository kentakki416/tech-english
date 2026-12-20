CREATE TABLE "weekly_missions" (
	"id" serial PRIMARY KEY,
	"completed_activity_key" varchar(100),
	"completed_at" timestamp(3),
	"grammar_target" integer NOT NULL,
	"reading_target" integer NOT NULL,
	"rescue_earned" boolean DEFAULT false NOT NULL,
	"user_id" integer NOT NULL,
	"vocabulary_target" integer NOT NULL,
	"week_start" date NOT NULL,
	"created_at" timestamp(3) DEFAULT now() NOT NULL,
	"updated_at" timestamp(3) NOT NULL,
	CONSTRAINT "weekly_missions_targets_check" CHECK ("reading_target" >= 1 AND "vocabulary_target" >= 1 AND "grammar_target" >= 0),
	CONSTRAINT "weekly_missions_completed_at_check" CHECK (("completed_at" IS NULL) = ("completed_activity_key" IS NULL) AND ("completed_at" IS NOT NULL OR NOT "rescue_earned"))
);
--> statement-breakpoint
ALTER TABLE "streak_rescues" ADD COLUMN "reason" text DEFAULT 'streak' NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "weekly_missions_user_id_week_start_key" ON "weekly_missions" ("user_id","week_start");--> statement-breakpoint
ALTER TABLE "weekly_missions" ADD CONSTRAINT "weekly_missions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "streak_rescues" ADD CONSTRAINT "streak_rescues_reason_check" CHECK ("reason" IN ('streak', 'weekly_mission'));