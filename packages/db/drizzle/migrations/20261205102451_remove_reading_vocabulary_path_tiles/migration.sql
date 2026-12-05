-- 読解と単語のマスを無くしたので、tile_kind の CHECK を文法の 2 つに作り直す前に、それらの行を消す（本番には出しておらず、行は開発の DB にだけある）
DELETE FROM "learning_path_completions" WHERE "tile_kind" IN ('reading', 'vocabulary');--> statement-breakpoint
ALTER TABLE "learning_path_completions" DROP CONSTRAINT "learning_path_completions_activity_check";--> statement-breakpoint
DROP INDEX "learning_path_completions_reading_attempt_id_key";--> statement-breakpoint
DROP INDEX "learning_path_completions_vocabulary_review_id_key";--> statement-breakpoint
ALTER TABLE "learning_path_completions" DROP COLUMN "reading_attempt_id";--> statement-breakpoint
ALTER TABLE "learning_path_completions" DROP COLUMN "vocabulary_review_id";--> statement-breakpoint
ALTER TABLE "learning_path_completions" DROP CONSTRAINT "learning_path_completions_tile_kind_check", ADD CONSTRAINT "learning_path_completions_tile_kind_check" CHECK ("tile_kind" IN ('grammar_section', 'grammar_test'));