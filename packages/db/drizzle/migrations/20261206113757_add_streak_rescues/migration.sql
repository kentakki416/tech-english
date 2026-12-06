CREATE TABLE "streak_rescues" (
	"id" serial PRIMARY KEY,
	"earned_on" date NOT NULL,
	"used_on" date,
	"user_id" integer NOT NULL,
	"created_at" timestamp(3) DEFAULT now() NOT NULL,
	"updated_at" timestamp(3) NOT NULL,
	CONSTRAINT "streak_rescues_used_on_check" CHECK ("used_on" IS NULL OR "used_on" > "earned_on")
);
--> statement-breakpoint
CREATE UNIQUE INDEX "streak_rescues_user_id_earned_on_key" ON "streak_rescues" ("user_id","earned_on");--> statement-breakpoint
CREATE UNIQUE INDEX "streak_rescues_user_id_used_on_key" ON "streak_rescues" ("user_id","used_on") WHERE "used_on" IS NOT NULL;--> statement-breakpoint
ALTER TABLE "streak_rescues" ADD CONSTRAINT "streak_rescues_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;