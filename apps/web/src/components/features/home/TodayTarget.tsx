import { ProgressRing } from "@/components/ui/ProgressRing"
import type { WeeklyPlanDay } from "@/features/learning-record/weekly-plan"

/**
 * 今日の学習の分を、1 日の分数に対する輪で描く。届いたら輪を閉じて中に印を出す
 */
function TodayTargetRing({ dailyMinutes, day }: { dailyMinutes: number, day: WeeklyPlanDay }) {
  const ratio = day.is_reached ? 1 : Math.min(day.study_minutes / dailyMinutes, 1)

  return (
    <ProgressRing ratio={ratio} size="md" tone="primary">
      {day.is_reached && (
        <svg className="size-4 text-primary" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" viewBox="0 0 24 24">
          <path d="M5 12.5l4.5 4.5L19 7" />
        </svg>
      )}
    </ProgressRing>
  )
}

/**
 * 今日の目安の行の値（dd）。予定した日は輪と「8 / 10 分」、届いたら「達成」を、お休みの日は藤色の輪と学んだ分を出す
 */
export function TodayTarget({ dailyMinutes, day }: { dailyMinutes: number, day: WeeklyPlanDay }) {
  if (!day.is_planned) {
    return (
      <dd className="ml-auto flex items-center gap-2">
        <span aria-hidden className="size-3 shrink-0 rounded-full border-2 border-select" />
        <span className="text-fg-muted">今日はお休みの日</span>
        {day.has_studied && <span className="text-fg tabular-nums">{day.study_minutes} 分学習</span>}
      </dd>
    )
  }

  return (
    <dd className="ml-auto flex items-center gap-2.5">
      <TodayTargetRing dailyMinutes={dailyMinutes} day={day} />
      <span className="text-fg tabular-nums">{day.study_minutes} / {dailyMinutes} 分</span>
      {day.is_reached && <span className="text-xs font-bold text-primary">達成</span>}
    </dd>
  )
}
