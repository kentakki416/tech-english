ALTER TABLE "user_goals" ADD COLUMN "daily_minutes" integer;--> statement-breakpoint
ALTER TABLE "user_goals" ADD COLUMN "study_weekdays" text[];--> statement-breakpoint
ALTER TABLE "user_goals" ADD CONSTRAINT "user_goals_daily_minutes_check" CHECK ("daily_minutes" IN (5, 10, 15, 30));--> statement-breakpoint
ALTER TABLE "user_goals" ADD CONSTRAINT "user_goals_study_schedule_pair_check" CHECK (("study_weekdays" IS NULL) = ("daily_minutes" IS NULL));--> statement-breakpoint
ALTER TABLE "user_goals" ADD CONSTRAINT "user_goals_study_weekdays_check" CHECK (cardinality("study_weekdays") >= 1 AND "study_weekdays" <@ ARRAY['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']::text[]);--> statement-breakpoint
-- 週の目標を予定に移す。規則は @repo/domain の convertWeeklyGoalToStudySchedule と同じ
UPDATE "user_goals"
SET
	"study_weekdays" = ARRAY['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'],
	"daily_minutes" = CASE "weekly_metric"
		WHEN 'minutes' THEN (
			SELECT "minutes" FROM unnest(ARRAY[5, 10, 15, 30]) AS "minutes"
			ORDER BY abs("minutes" * 7 - "weekly_target"), "minutes" DESC
			LIMIT 1
		)
		ELSE 10
	END
WHERE "weekly_metric" IS NOT NULL;
