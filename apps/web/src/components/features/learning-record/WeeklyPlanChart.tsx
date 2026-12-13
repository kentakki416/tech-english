import { InlineSeparator } from "@/components/ui/InlineSeparator"
import type { WeeklyGoalSummary } from "@/features/home/home-state"
import {
  describeWeeklyPlanDay,
  getWeeklyPlanDayLabel,
  resolveWeeklyPlanScaleMinutes,
  type WeeklyPlan,
  type WeeklyPlanDay,
} from "@/features/learning-record/weekly-plan"

/**
 * 学んだ日の棒の一番低い高さ（%）。1 分に満たない日も学んだことが見えるようにする
 */
const MIN_STUDY_BAR_PERCENT = 6

/**
 * 1 日の分数に届いた日に添えるチェックの印を描く
 */
function CheckIcon({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden className={`shrink-0 ${className}`} fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" viewBox="0 0 24 24">
      <path d="M5 12.5l4.5 4.5L19 7" />
    </svg>
  )
}

/**
 * 1 日の列。上に学習した分（目安に届いたら印）、予定した日は枠の棒、学んだ分は黄緑の棒、お休みの日は棒の下に藤色の輪、下に曜日を出す
 */
function WeeklyPlanColumn({ day, label, plan, scaleMinutes, today }: {
  day: WeeklyPlanDay
  label: string
  plan: WeeklyPlan
  scaleMinutes: number
  today: string
}) {
  const isToday = day.date === today
  /**
   * 予定した日は、今日までなら学んでいなくても 0 を出す（予定したのに学ばなかったことを数字でも分かるようにする）
   */
  const shouldShowMinutes = day.has_studied || (day.is_planned && day.date <= today)
  const planPercent = (plan.daily_minutes / scaleMinutes) * 100
  const studyPercent = Math.max((Math.min(day.study_minutes, scaleMinutes) / scaleMinutes) * 100, MIN_STUDY_BAR_PERCENT)

  return (
    <li className="flex min-w-0 flex-col items-center">
      <span aria-hidden className={`flex h-5 items-center gap-0.5 text-xs tabular-nums ${day.is_reached ? "font-bold text-primary" : "text-fg-muted"}`}>
        {day.is_reached && <CheckIcon className="size-3" />}
        {shouldShowMinutes ? day.study_minutes : ""}
      </span>
      <div aria-hidden className="relative mt-1 flex h-24 w-full max-w-11 items-end justify-center">
        {day.is_planned && (
          <span className={`absolute inset-x-0 bottom-0 rounded-md border-2 ${day.date > today ? "border-dashed" : ""} border-line-control`} style={{ height: `${planPercent}%` }} />
        )}
        {day.has_studied && (
          <span className="relative mx-1 w-full rounded-sm bg-primary" style={{ height: `${studyPercent}%` }} />
        )}
      </div>
      <span aria-hidden className="mt-1.5 grid h-3 place-items-center">
        {!day.is_planned && <span className="size-2.5 rounded-full border-2 border-select" />}
      </span>
      <span aria-hidden className={`mt-1 grid size-7 place-items-center rounded-full text-xs ${isToday ? "bg-raised font-bold text-fg ring-1 ring-fg/60" : "text-fg-muted"}`}>
        {label}
      </span>
      <span className="sr-only">{describeWeeklyPlanDay(day, { dailyMinutes: plan.daily_minutes, today })}</span>
    </li>
  )
}

/**
 * 今週の予定と実績を、月曜〜日曜の 7 本の縦の棒で出す。予定した日は枠、学んだ分は黄緑の棒（予定を超えた分は枠の上へ伸びる）、
 * お休みの日は藤色の輪で示し、棒の上に学んだ分、目安に届いた日は印を添える。見出しの横に今週の目標の進みを出す
 */
export function WeeklyPlanChart({ plan, today, weeklyGoal }: { plan: WeeklyPlan, today: string, weeklyGoal: WeeklyGoalSummary | null }) {
  const scaleMinutes = resolveWeeklyPlanScaleMinutes(plan)

  return (
    <section aria-labelledby="weekly-plan-heading">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="text-base font-semibold text-fg" id="weekly-plan-heading">今週の予定と実績</h2>
        <p className="text-sm text-fg-muted">
          1 日の目安 <span className="text-fg tabular-nums">{plan.daily_minutes} 分</span>
          {weeklyGoal && (
            <>
              <InlineSeparator size="sm" />
              今週 <span className="text-fg tabular-nums">{weeklyGoal.progress} / {weeklyGoal.target} {weeklyGoal.unit}</span>
            </>
          )}
        </p>
      </div>
      <ol className="mt-4 grid grid-cols-7 gap-1 sm:gap-3">
        {plan.days.map((day, index) => (
          <WeeklyPlanColumn key={day.date} day={day} label={getWeeklyPlanDayLabel(index)} plan={plan} scaleMinutes={scaleMinutes} today={today} />
        ))}
      </ol>
      <ul className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-fg-faint">
        <li className="flex items-center gap-1.5">
          <span aria-hidden className="h-3 w-2.5 rounded-[3px] border-2 border-line-control" />
          予定した日
        </li>
        <li className="flex items-center gap-1.5">
          <span aria-hidden className="h-3 w-2 rounded-[2px] bg-primary" />
          学んだ分（棒の上の数字は分）
        </li>
        <li className="flex items-center gap-1.5">
          <CheckIcon className="size-3 text-primary" />
          目安に届いた日
        </li>
        <li className="flex items-center gap-1.5">
          <span aria-hidden className="size-2.5 rounded-full border-2 border-select" />
          お休みの日
        </li>
      </ul>
    </section>
  )
}
