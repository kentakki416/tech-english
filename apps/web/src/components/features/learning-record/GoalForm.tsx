"use client"

import { useActionState, useState } from "react"

import type { GetUserGoalResponse } from "@repo/api-schema"

import type { GoalFormState } from "@/app/(with-nav)/settings/actions"
import { StudyDailyMinutesPicker, StudyWeekdayPicker } from "@/components/features/learning-record/StudySchedulePicker"
import { BottomActionBar } from "@/components/features/navigation/BottomActionBar"
import { SubmitButton } from "@/components/ui/SubmitButton"
import { formatWeeklyStudyPlan, resolveStudySchedulePlan } from "@/features/learning-record/study-schedule"
import { defineClassNames } from "@/libs/class-names"

type Goal = GetUserGoalResponse["goal"]

type SaveGoalAction = (prev: GoalFormState, formData: FormData) => Promise<GoalFormState>

/**
 * 目標の文字数の上限（API の検証と同じ。超えたら文字数を wrong で出す）
 */
const GOAL_TEXT_MAX = 200

const inputClass = defineClassNames("rounded-lg border-2 border-line-control bg-canvas px-3 py-2 text-sm text-fg outline-none placeholder:text-fg-faint focus:border-focus focus:ring-4 focus:ring-focus/15")

/**
 * 目標の文・目標日・学習の予定（学ぶ曜日と 1 日の分数）を入力するフォームを出す。「保存」で action に送って保存し、保存できた・失敗の文言を出す。
 * 予定から出る週の目標をその場で出し、曜日を 1 つも選んでいなければ予定なしで保存することを出す
 */
export function GoalForm({ action, goal }: { action: SaveGoalAction, goal: Goal }) {
  const [saveState, formAction] = useActionState(action, { status: "idle" })
  const [goalText, setGoalText] = useState(goal?.goal_text ?? "")
  const [targetDate, setTargetDate] = useState(goal?.target_date ?? "")
  const [plan, setPlan] = useState(() => resolveStudySchedulePlan(goal))
  /**
   * 保存後に入力を変えたら「保存しました」を消す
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
          className={`${inputClass} mt-2 block h-11 w-full sm:w-56`}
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
        <legend className="text-sm text-fg">学習の予定</legend>
        <p className="mt-1 text-xs text-fg-muted">予定から週の目標（曜日の数 × 1 日の分数）を出します。週は月曜日から始まります。</p>
        <p className="mt-4 text-xs text-fg-muted" id="study-weekdays-label">学ぶ曜日</p>
        <div className="mt-1">
          <StudyWeekdayPicker
            labelledBy="study-weekdays-label"
            value={plan.weekdays}
            onChange={(weekdays) => {
              setPlan({ ...plan, weekdays })
              markEdited()
            }}
          />
        </div>
        <p className="mt-4 text-xs text-fg-muted" id="study-minutes-label">1 日の分数</p>
        <div className="mt-2">
          <StudyDailyMinutesPicker
            labelledBy="study-minutes-label"
            value={plan.dailyMinutes}
            onChange={(dailyMinutes) => {
              setPlan({ ...plan, dailyMinutes })
              markEdited()
            }}
          />
        </div>
        <p className="mt-4 text-sm text-fg">
          {plan.weekdays.length === 0 ? "予定なし（曜日を選ぶと、ホームと進捗に週の目標を出します）" : formatWeeklyStudyPlan(plan)}
        </p>
      </fieldset>
      <BottomActionBar className="flex flex-wrap items-center gap-3 border-t border-line pt-5 max-sm:-mx-5 max-sm:px-5">
        <SubmitButton pendingLabel="保存しています…">保存</SubmitButton>
        {saveState.status === "saved" && !isEditedAfterSubmit && <p className="text-sm text-correct" role="status">保存しました</p>}
        {saveState.status === "error" && <p className="text-sm text-wrong" role="alert">{saveState.message}</p>}
      </BottomActionBar>
    </form>
  )
}
