-- 週の目標の列を消す前に、予定と食い違う行の予定を週の目標から直す。食い違うのは、予定を知らない前の版の api が週の目標の列だけを書いた行。
-- 直し方はこの migration の前の版の api が読むときと同じ：週の目標が無ければ予定も無し。学習時間で、今の予定から出る週の分数と同じなら今の予定のまま。
-- ほかは毎日学ぶ予定にし、1 日の分数は、学習時間なら 7 日分が週の目標に一番近い選択肢（同じ近さなら長い方）、問題数なら 10 分。
-- 予定を直した行は、週の目標を書いた時刻（その行を最後に保存した日時）に予定を変えたことにする
WITH "resolved" AS (
	SELECT
		"id",
		CASE
			WHEN "weekly_metric" IS NULL THEN NULL
			WHEN "weekly_metric" = 'minutes' AND "weekly_target" = cardinality("study_weekdays") * "daily_minutes" THEN "study_weekdays"
			ELSE ARRAY['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']
		END AS "study_weekdays",
		CASE
			WHEN "weekly_metric" IS NULL THEN NULL
			WHEN "weekly_metric" = 'minutes' AND "weekly_target" = cardinality("study_weekdays") * "daily_minutes" THEN "daily_minutes"
			WHEN "weekly_metric" = 'minutes' THEN (
				SELECT "minutes" FROM unnest(ARRAY[5, 10, 15, 30]) AS "minutes"
				ORDER BY abs("minutes" * 7 - "weekly_target"), "minutes" DESC
				LIMIT 1
			)
			ELSE 10
		END AS "daily_minutes"
	FROM "user_goals"
)
UPDATE "user_goals"
SET
	"study_weekdays" = "resolved"."study_weekdays",
	"daily_minutes" = "resolved"."daily_minutes",
	"study_schedule_updated_at" = "user_goals"."updated_at"
FROM "resolved"
WHERE "resolved"."id" = "user_goals"."id"
	AND (
		"resolved"."study_weekdays" IS DISTINCT FROM "user_goals"."study_weekdays"
		OR "resolved"."daily_minutes" IS DISTINCT FROM "user_goals"."daily_minutes"
	);--> statement-breakpoint
ALTER TABLE "user_goals" DROP CONSTRAINT "user_goals_weekly_metric_check";--> statement-breakpoint
ALTER TABLE "user_goals" DROP CONSTRAINT "user_goals_weekly_pair_check";--> statement-breakpoint
ALTER TABLE "user_goals" DROP CONSTRAINT "user_goals_weekly_target_check";--> statement-breakpoint
ALTER TABLE "user_goals" DROP COLUMN "weekly_metric";--> statement-breakpoint
ALTER TABLE "user_goals" DROP COLUMN "weekly_target";