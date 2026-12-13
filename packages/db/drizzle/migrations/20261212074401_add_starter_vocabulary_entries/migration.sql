CREATE TABLE "starter_vocabulary_entries" (
	"id" serial PRIMARY KEY,
	"category" text NOT NULL,
	"citation" text NOT NULL,
	"difficulty" smallint NOT NULL,
	"lemma" text NOT NULL,
	"meaning_ja" text NOT NULL,
	"note_ja" text,
	"part_of_speech" text NOT NULL,
	"position" integer NOT NULL,
	"sentence" text NOT NULL,
	"sentence_ja" text NOT NULL,
	"source" text NOT NULL,
	"surface" text NOT NULL,
	"created_at" timestamp(3) DEFAULT now() NOT NULL,
	"updated_at" timestamp(3) NOT NULL,
	CONSTRAINT "starter_vocabulary_entries_lemma_check" CHECK ("lemma" = lower(btrim("lemma")) AND char_length("lemma") BETWEEN 1 AND 200),
	CONSTRAINT "starter_vocabulary_entries_difficulty_check" CHECK ("difficulty" IN (1, 2, 3)),
	CONSTRAINT "starter_vocabulary_entries_part_of_speech_check" CHECK ("part_of_speech" IN ('名詞', '動詞', '形容詞', '副詞', '前置詞', '接続詞', '句動詞', '熟語')),
	CONSTRAINT "starter_vocabulary_entries_source_check" CHECK ("source" IN ('api_reference', 'changelog', 'chat', 'cli', 'code_comment', 'code_review', 'commit_message', 'docs', 'error_message', 'issue', 'log', 'pull_request')),
	CONSTRAINT "starter_vocabulary_entries_position_check" CHECK ("position" >= 0)
);
--> statement-breakpoint
CREATE UNIQUE INDEX "starter_vocabulary_entries_lemma_key" ON "starter_vocabulary_entries" ("lemma");