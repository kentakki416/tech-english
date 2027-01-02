import Link from "next/link"

import type { GetUserStatsResponse } from "@repo/api-schema"

import { TAP_TARGET_CLASS } from "@/components/ui/tap-target-class-name"

type GoalProgress = NonNullable<GetUserStatsResponse["goal"]>

/**
 * 問題数の週の目標を、1 問 1 本の線で並べる目標値の上限
 */
const SEGMENTED_TARGET_MAX = 10

/**
 * 目標の文・目標日・週の目標の指標のどれかが入っているかを返す。設定画面ですべて空欄にして保存した目標は、どれも null なので false になる
 */
const hasGoalContent = (goal: GoalProgress): boolean =>
  goal.goal_text !== null || goal.target_date !== null || goal.weekly_metric !== null

/**
 * 今週の週の目標の進みを「進み / 目標値 単位」と線で出し、達成したか・あと何問（何分）で達成かを添える。
 * 問題数で目標値が SEGMENTED_TARGET_MAX 以下なら 1 問 1 本の線を並べ、それ以外は 1 本の線を割合で塗る。週の目標が無ければ何も出さない
 */
function WeeklyProgress({ goal }: { goal: GoalProgress }) {
  const { is_weekly_achieved: isAchieved, weekly_metric: metric, weekly_progress: progress, weekly_target: target } = goal
  if (metric === null || target === null || progress === null) return null

  const unit = metric === "passages" ? "問" : "分"
  const isSegmented = metric === "passages" && target <= SEGMENTED_TARGET_MAX

  return (
    <div className="mt-5">
      <p className="flex items-baseline justify-between text-sm">
        <span className="text-fg-muted">今週</span>
        <span className="text-fg tabular-nums">
          {progress} / {target} {unit}
        </span>
      </p>
      {isSegmented ? (
        <div aria-hidden className="mt-2 flex gap-1">
          {Array.from({ length: target }, (_, index) => (
            <span key={index} className={`h-1.5 flex-1 rounded-full ${index < progress ? "bg-primary" : "bg-heat-0"}`} />
          ))}
        </div>
      ) : (
        <div aria-hidden className="mt-2 h-1.5 rounded-full bg-heat-0">
          <span className="block h-full rounded-full bg-primary" style={{ width: `${Math.min(progress / target, 1) * 100}%` }} />
        </div>
      )}
      <p className={`mt-2 text-xs ${isAchieved ? "text-primary" : "text-fg-faint"}`}>
        {isAchieved ? "今週の目標を達成しました。" : `あと ${target - progress} ${unit}で今週の目標を達成します。`}
      </p>
    </div>
  )
}

/**
 * 目標の文、目標日と残りの日数、今週の目標の進みを出し、「編集」で設定画面へ進む。目標の文・目標日・週の目標のどれも無ければ、
 * 予定を決めると今週の目標が出ることを伝える文だけを出し、リンクは出さない
 */
export function GoalPanel({ goal }: { goal: GetUserStatsResponse["goal"] }) {
  if (goal === null || !hasGoalContent(goal)) {
    return (
      <section className="p-5">
        <h2 className="text-sm text-fg-muted">目標</h2>
        <p className="mt-2 text-sm text-fg-faint">目標はまだありません。予定を決めると、ここに今週の目標が出ます。</p>
      </section>
    )
  }

  return (
    <section className="p-5">
      <div className="flex items-baseline justify-between">
        <h2 className="text-sm text-fg-muted">目標</h2>
        <Link className={`text-xs text-fg-muted hover:text-fg ${TAP_TARGET_CLASS}`} href="/settings">編集</Link>
      </div>
      {goal.goal_text !== null && <p className="mt-2 text-[15px] leading-relaxed text-fg">{goal.goal_text}</p>}
      {goal.target_date !== null && (
        <p className="mt-1.5 text-xs text-fg-muted">
          {goal.target_date.replaceAll("-", "/")} まで
          <span className="ml-1 text-fg tabular-nums">
            {goal.days_left !== null && goal.days_left >= 0 ? `あと ${goal.days_left} 日` : "目標日を過ぎています"}
          </span>
        </p>
      )}
      <WeeklyProgress goal={goal} />
    </section>
  )
}
