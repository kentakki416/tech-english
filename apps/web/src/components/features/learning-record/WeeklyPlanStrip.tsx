import { describeWeeklyPlanDay, getWeeklyPlanDayLabel, type WeeklyPlan, type WeeklyPlanDay } from "@/features/learning-record/weekly-plan"

/**
 * 1 日のマスの形と色のクラスを返す。予定した日は角のある枠、お休みの日は藤色の丸、学んだ日は黄緑で塗る
 */
const buildDayCellClassName = (day: WeeklyPlanDay): string => {
  if (day.is_planned) return day.has_studied ? "rounded-[5px] border-primary bg-primary text-on-primary" : "rounded-[5px] border-line-control text-fg-muted"
  return day.has_studied ? "rounded-full border-select bg-primary text-on-primary" : "rounded-full border-select text-fg-muted"
}

/**
 * 今週の予定と学習を、月曜〜日曜の 7 つの小さなマスで出す。マスの形で予定した日（角）とお休みの日（丸）を、塗りで学んだ日を分け、今日のマスの下に点を付ける
 */
export function WeeklyPlanStrip({ plan, today }: { plan: WeeklyPlan, today: string }) {
  return (
    <ol className="flex gap-1">
      {plan.days.map((day, index) => (
        <li key={day.date} className="flex flex-col items-center">
          <span aria-hidden className={`grid size-6 place-items-center border-2 text-[11px] font-bold ${buildDayCellClassName(day)}`}>
            {getWeeklyPlanDayLabel(index)}
          </span>
          <span aria-hidden className={`mt-0.5 size-1 rounded-full ${day.date === today ? "bg-fg" : ""}`} />
          <span className="sr-only">{describeWeeklyPlanDay(day, { dailyMinutes: plan.daily_minutes, today })}</span>
        </li>
      ))}
    </ol>
  )
}
