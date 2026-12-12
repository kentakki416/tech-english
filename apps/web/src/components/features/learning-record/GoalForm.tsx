"use client"

import { useActionState, useState } from "react"

import type { GetUserGoalResponse } from "@repo/api-schema"

import type { GoalFormState } from "@/app/(with-nav)/settings/actions"
import { BottomActionBar } from "@/components/features/navigation/BottomActionBar"
import { FOCUS_RING_CLASS } from "@/components/ui/focus-ring-class-name"
import { SubmitButton } from "@/components/ui/SubmitButton"
import { defineClassNames } from "@/libs/class-names"

type Goal = GetUserGoalResponse["goal"]

type GoalMetric = NonNullable<NonNullable<Goal>["weekly_metric"]>

type WeeklyMetricOption = "none" | GoalMetric

type SaveGoalAction = (prev: GoalFormState, formData: FormData) => Promise<GoalFormState>

const METRIC_OPTIONS: { key: WeeklyMetricOption, label: string }[] = [
  { key: "none", label: "設定しない" },
  { key: "passages", label: "問題数" },
  { key: "minutes", label: "学習時間" },
]

/**
 * 指標を選んだときの週の目標値の初期値（保存済みの指標と同じならその値）
 */
const DEFAULT_WEEKLY_TARGETS: Record<GoalMetric, number> = {
  minutes: 60,
  passages: 5,
}

/**
 * 目標の文字数の上限（API の検証と同じ。超えたら文字数を wrong で出す）
 */
const GOAL_TEXT_MAX = 200

const inputClass = defineClassNames("rounded-lg border-2 border-line-control bg-canvas px-3 py-2 text-sm text-fg outline-none placeholder:text-fg-faint focus:border-focus focus:ring-4 focus:ring-focus/15")

/**
 * 週の目標の指標を metric にしたときに、目標値の入力欄へ入れる値を文字列で返す。保存済みの目標が同じ指標ならその目標値、違えば DEFAULT_WEEKLY_TARGETS の値
 */
const resolveWeeklyTarget = (goal: Goal, metric: GoalMetric): string =>
  String(goal?.weekly_metric === metric && goal.weekly_target !== null ? goal.weekly_target : DEFAULT_WEEKLY_TARGETS[metric])

/**
 * 目標の文・目標日・週の目標（指標と目標値）を入力するフォームを出す。「目標を保存」で action に送って保存し、保存できた・失敗の文言を出す。
 * 週の目標の指標を別の指標に切り替えると、目標値を resolveWeeklyTarget の値に入れ替える
 */
export function GoalForm({ action, goal }: { action: SaveGoalAction, goal: Goal }) {
  const [saveState, formAction] = useActionState(action, { status: "idle" })
  const [goalText, setGoalText] = useState(goal?.goal_text ?? "")
  const [targetDate, setTargetDate] = useState(goal?.target_date ?? "")
  const [metric, setMetric] = useState<WeeklyMetricOption>(goal?.weekly_metric ?? "none")
  const [weeklyTarget, setWeeklyTarget] = useState(goal?.weekly_metric ? resolveWeeklyTarget(goal, goal.weekly_metric) : "")
  /**
   * 保存後に入力を変えたら「目標を保存しました」を消す
   */
  const [isEditedAfterSubmit, setIsEditedAfterSubmit] = useState(false)

  /**
   * 入力のどれかを変えたことを isEditedAfterSubmit に記録する（次に保存するまで残る）
   */
  const markEdited = () => setIsEditedAfterSubmit(true)

  return (
    <form
      action={formAction}
      className="mt-5 space-y-6 rounded-xl border border-line bg-surface p-5 max-sm:pb-0 sm:p-6"
      onSubmit={() => setIsEditedAfterSubmit(false)}
    >
      <div>
        <label className="flex items-baseline justify-between text-sm text-fg" htmlFor="goal-text">
          目標
          <span className={`text-xs tabular-nums ${goalText.length > GOAL_TEXT_MAX ? "text-wrong" : "text-fg-faint"}`}>
            {goalText.length} / {GOAL_TEXT_MAX}
          </span>
        </label>
        <textarea
          className={`${inputClass} mt-2 min-h-20 w-full resize-y leading-relaxed`}
          id="goal-text"
          name="goal_text"
          onChange={(event) => {
            setGoalText(event.target.value)
            markEdited()
          }}
          placeholder="例：英語の公式ドキュメントを辞書なしで読めるようになる"
          value={goalText}
        />
      </div>
      <div>
        <label className="block text-sm text-fg" htmlFor="goal-date">目標日</label>
        <input
          className={`${inputClass} mt-2 block w-full sm:w-56`}
          id="goal-date"
          name="target_date"
          onChange={(event) => {
            setTargetDate(event.target.value)
            markEdited()
          }}
          type="date"
          value={targetDate}
        />
      </div>
      <fieldset>
        <legend className="text-sm text-fg">週の目標</legend>
        <p className="mt-1 text-xs text-fg-muted">週は月曜日から始まります。</p>
        <input name="weekly_metric" type="hidden" value={metric} />
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <div aria-label="週の目標の指標" className="flex rounded-md border border-line-strong p-0.5 text-sm" role="radiogroup">
            {METRIC_OPTIONS.map(option => (
              <button
                key={option.key}
                aria-checked={metric === option.key}
                className={`rounded px-3 py-1 ${FOCUS_RING_CLASS} ${
                  metric === option.key ? "bg-raised text-fg" : "text-fg-muted hover:text-fg"
                }`}
                onClick={() => {
                  if (option.key !== metric && option.key !== "none") setWeeklyTarget(resolveWeeklyTarget(goal, option.key))
                  setMetric(option.key)
                  markEdited()
                }}
                role="radio"
                type="button"
              >
                {option.label}
              </button>
            ))}
          </div>
          {metric !== "none" && (
            <span className="flex items-center gap-2 text-sm whitespace-nowrap text-fg-muted">
              週に
              <input
                aria-label="週の目標値"
                className={`${inputClass} w-20 text-right tabular-nums`}
                min={1}
                name="weekly_target"
                onChange={(event) => {
                  setWeeklyTarget(event.target.value)
                  markEdited()
                }}
                type="number"
                value={weeklyTarget}
              />
              {metric === "passages" ? "問" : "分"}
            </span>
          )}
        </div>
      </fieldset>
      <BottomActionBar className="flex flex-wrap items-center gap-3 border-t border-line pt-5 max-sm:-mx-5 max-sm:px-5">
        <SubmitButton pendingLabel="保存しています…">目標を保存</SubmitButton>
        {saveState.status === "saved" && !isEditedAfterSubmit && <p className="text-sm text-correct" role="status">目標を保存しました</p>}
        {saveState.status === "error" && <p className="text-sm text-wrong" role="alert">{saveState.message}</p>}
      </BottomActionBar>
    </form>
  )
}
