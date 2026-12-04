CREATE TABLE "learning_path_completions" (
	"id" serial PRIMARY KEY,
	"celebrated_at" timestamp(3),
	"completed_at" timestamp(3) NOT NULL,
	"reading_attempt_id" integer,
	"tile_key" text NOT NULL,
	"tile_kind" text NOT NULL,
	"user_id" integer NOT NULL,
	"vocabulary_review_id" integer,
	"created_at" timestamp(3) DEFAULT now() NOT NULL,
	"updated_at" timestamp(3) NOT NULL,
	CONSTRAINT "learning_path_completions_tile_kind_check" CHECK ("tile_kind" IN ('grammar_section', 'grammar_test', 'reading', 'vocabulary')),
	CONSTRAINT "learning_path_completions_activity_check" CHECK (("reading_attempt_id" IS NULL OR "tile_kind" = 'reading') AND ("vocabulary_review_id" IS NULL OR "tile_kind" = 'vocabulary'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX "learning_path_completions_user_id_tile_key_key" ON "learning_path_completions" ("user_id","tile_key");--> statement-breakpoint
CREATE UNIQUE INDEX "learning_path_completions_reading_attempt_id_key" ON "learning_path_completions" ("reading_attempt_id") WHERE "reading_attempt_id" IS NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "learning_path_completions_vocabulary_review_id_key" ON "learning_path_completions" ("vocabulary_review_id") WHERE "vocabulary_review_id" IS NOT NULL;--> statement-breakpoint
ALTER TABLE "learning_path_completions" ADD CONSTRAINT "learning_path_completions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;