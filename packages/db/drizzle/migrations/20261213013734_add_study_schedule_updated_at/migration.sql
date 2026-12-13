ALTER TABLE "user_goals" ADD COLUMN "study_schedule_updated_at" timestamp(3) DEFAULT now() NOT NULL;--> statement-breakpoint
-- 予定を最後に変えた日時は残っていないので、目標を最後に保存した日時（updated_at）で埋める。
-- ただし予定は 20261212102134_add_study_schedule の migration が updated_at を変えずに週の目標から移したので、予定のある行はその migration を流した日時より前にしない。
-- 日時の列はタイムゾーン無しの UTC なので、applied_at（timestamptz）は UTC に直す。履歴の行が無いか applied_at が NULL なら、今の日時にする
UPDATE "user_goals"
SET "study_schedule_updated_at" = CASE
	WHEN "study_weekdays" IS NULL THEN "updated_at"
	ELSE GREATEST("updated_at", (
		SELECT COALESCE(max("applied_at"), now()) AT TIME ZONE 'UTC'
		FROM "drizzle"."__drizzle_migrations"
		WHERE "name" = '20261212102134_add_study_schedule'
	))
END;
