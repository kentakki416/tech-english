CREATE TABLE "grammar_activities" (
	"id" serial PRIMARY KEY,
	"active_seconds" smallint NOT NULL,
	"answer" jsonb,
	"client_activity_id" uuid NOT NULL,
	"correct_count" smallint,
	"exercise_count" smallint,
	"exercise_key" text,
	"is_correct" boolean,
	"kind" text NOT NULL,
	"section_key" text NOT NULL,
	"study_date" date NOT NULL,
	"user_id" integer NOT NULL,
	"created_at" timestamp(3) DEFAULT now() NOT NULL,
	"updated_at" timestamp(3) NOT NULL,
	CONSTRAINT "grammar_activities_kind_check" CHECK ("kind" IN ('answer', 'complete', 'test')),
	CONSTRAINT "grammar_activities_shape_check" CHECK (("kind" = 'answer' AND "exercise_key" IS NOT NULL AND "answer" IS NOT NULL AND "is_correct" IS NOT NULL AND "correct_count" IS NULL AND "exercise_count" IS NULL)
        OR ("kind" = 'complete' AND "exercise_key" IS NULL AND "answer" IS NULL AND "is_correct" IS NULL AND "correct_count" IS NULL AND "exercise_count" IS NULL)
        OR ("kind" = 'test' AND "exercise_key" IS NULL AND "answer" IS NOT NULL AND "is_correct" IS NULL AND "correct_count" IS NOT NULL AND "exercise_count" IS NOT NULL)),
	CONSTRAINT "grammar_activities_active_seconds_check" CHECK ("active_seconds" BETWEEN 0 AND 1800),
	CONSTRAINT "grammar_activities_test_count_check" CHECK ("correct_count" IS NULL OR "correct_count" BETWEEN 0 AND "exercise_count")
);
--> statement-breakpoint
CREATE TABLE "grammar_section_progress" (
	"id" serial PRIMARY KEY,
	"completed_activity_id" integer,
	"completed_at" timestamp(3),
	"completed_study_date" date,
	"correct_count" smallint,
	"exercise_count" smallint NOT NULL,
	"section_key" text NOT NULL,
	"user_id" integer NOT NULL,
	"created_at" timestamp(3) DEFAULT now() NOT NULL,
	"updated_at" timestamp(3) NOT NULL,
	CONSTRAINT "grammar_section_progress_completion_check" CHECK (("completed_at" IS NULL) = ("completed_study_date" IS NULL)
        AND ("completed_at" IS NULL) = ("completed_activity_id" IS NULL)
        AND ("completed_at" IS NULL) = ("correct_count" IS NULL)),
	CONSTRAINT "grammar_section_progress_correct_count_check" CHECK ("correct_count" IS NULL OR "correct_count" BETWEEN 0 AND "exercise_count")
);
--> statement-breakpoint
ALTER TABLE "learning_path_completions" ADD COLUMN "grammar_activity_id" integer;--> statement-breakpoint
CREATE UNIQUE INDEX "grammar_activities_user_id_client_activity_id_key" ON "grammar_activities" ("user_id","client_activity_id");--> statement-breakpoint
CREATE INDEX "grammar_activities_user_id_study_date_idx" ON "grammar_activities" ("user_id","study_date");--> statement-breakpoint
CREATE INDEX "grammar_activities_user_id_section_key_idx" ON "grammar_activities" ("user_id","section_key");--> statement-breakpoint
CREATE UNIQUE INDEX "grammar_section_progress_user_id_section_key_key" ON "grammar_section_progress" ("user_id","section_key");--> statement-breakpoint
CREATE UNIQUE INDEX "learning_path_completions_grammar_activity_id_key" ON "learning_path_completions" ("grammar_activity_id") WHERE "grammar_activity_id" IS NOT NULL;--> statement-breakpoint
ALTER TABLE "grammar_activities" ADD CONSTRAINT "grammar_activities_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;--> statement-breakpoint
ALTER TABLE "grammar_section_progress" ADD CONSTRAINT "grammar_section_progress_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;