import { useState } from "react"
import { StyleSheet, Text, TextInput, View } from "react-native"

import { type GetUserGoalResponse, STUDY_DAILY_MINUTES, updateUserGoalRequestSchema } from "@repo/api-schema"

import { appStyles } from "@/components/ui/app-styles"
import { PrimaryButton } from "@/components/ui/PrimaryButton"
import { Segment } from "@/components/ui/Segment"
import { WeekdaySelector } from "@/components/ui/WeekdaySelector"
import { THEME_COLORS } from "@/const/design-theme"
import { learningRecordApi } from "@/features/learning-record/learning-record.api"
import {
  convertStudySchedulePlanToRequest,
  convertStudyWeekdaysToIsoWeekdays,
  formatWeeklyStudyPlan,
  resolveStudySchedulePlan,
  type StudyDailyMinutes,
  toggleStudyWeekday,
} from "@/features/learning-record/study-schedule"

import { TargetDateField } from "./TargetDateField"

type Goal = GetUserGoalResponse["goal"]

type SaveState =
  | { kind: "error", message: string }
  | { kind: "idle" }
  | { kind: "saved" }
  | { kind: "saving" }

const DAILY_MINUTES_OPTIONS: { key: StudyDailyMinutes, label: string }[] = STUDY_DAILY_MINUTES.map(minutes => ({ key: minutes, label: `${minutes} 分` }))

/**
 * 目標の文字数の上限（API の検証と同じ。超えたら文字数を wrong で出す）
 */
const GOAL_TEXT_MAX = 200

/**
 * 入力の前後の空白を除いて返す。空欄・空白だけなら null を返す
 */
const convertBlankToNull = (value: string): string | null =>
  /**
   * API は空文字を受け付けないので、空欄は null にする
   */
  (value.trim() === "" ? null : value.trim())

/**
 * 学習の目標（目標の文・目標日）と予定（学ぶ曜日と 1 日の分数）の入力欄を表示し、「保存」で API に保存する。
 * 予定から出る週の目標をその場で出し、曜日を 1 つも選んでいなければ予定なしで保存することを出す。
 * 入力が検証を通らない・保存に失敗したときはその文を、保存できたら「保存しました」を出す
 */
export function GoalForm({ goal }: { goal: Goal }) {
  const [goalText, setGoalText] = useState(goal?.goal_text ?? "")
  const [targetDate, setTargetDate] = useState(goal?.target_date ?? "")
  const [plan, setPlan] = useState(() => resolveStudySchedulePlan(goal))
  const [saveState, setSaveState] = useState<SaveState>({ kind: "idle" })
  const isSaving = saveState.kind === "saving"

  /**
   * 入力を変えたときに、「目標を保存しました」とエラーの表示を消す。保存している間は何もしない
   */
  const markEdited = () => {
    if (!isSaving) setSaveState({ kind: "idle" })
  }

  /**
   * 入力を検証して目標と予定を API に保存する。空欄と曜日を選んでいない予定は null にして送り、保存できたら目標の文と目標日を保存後の値に揃える
   */
  const saveGoal = async () => {
    const parsedGoalRequest = updateUserGoalRequestSchema.safeParse({
      goal_text: convertBlankToNull(goalText),
      study_schedule: convertStudySchedulePlanToRequest(plan),
      target_date: convertBlankToNull(targetDate),
    })
    if (!parsedGoalRequest.success) {
      setSaveState({ kind: "error", message: "入力内容を確認してください。" })
      return
    }

    setSaveState({ kind: "saving" })
    try {
      const saveResponse = await learningRecordApi.saveGoal(parsedGoalRequest.data)
      /**
       * 前後の空白を除いた保存後の値に揃える
       */
      setGoalText(saveResponse.goal.goal_text ?? "")
      setTargetDate(saveResponse.goal.target_date ?? "")
      setSaveState({ kind: "saved" })
    } catch (error) {
      console.warn("Failed to save goal:", error)
      setSaveState({ kind: "error", message: "保存に失敗しました。時間をおいて再度お試しください。" })
    }
  }

  return (
    <View style={appStyles.card}>
      <View style={styles.body}>
        <View style={styles.rowBetween}>
          <Text style={styles.label}>目標</Text>
          <Text style={[styles.counter, goalText.length > GOAL_TEXT_MAX && styles.counterOver]}>{goalText.length} / {GOAL_TEXT_MAX}</Text>
        </View>
        <TextInput
          accessibilityLabel="目標"
          multiline
          placeholder="例：英語の公式ドキュメントを辞書なしで読めるようになる"
          placeholderTextColor={THEME_COLORS.fgFaint}
          style={[styles.input, styles.textArea]}
          value={goalText}
          onChangeText={(value) => {
            setGoalText(value)
            markEdited()
          }}
        />

        <Text style={[styles.label, styles.fieldGap]}>目標日</Text>
        <TargetDateField
          value={targetDate}
          onChange={(value) => {
            setTargetDate(value)
            markEdited()
          }}
        />

        <Text style={[styles.label, styles.fieldGap]}>学習の予定</Text>
        <Text style={styles.hint}>予定から週の目標（曜日の数 × 1 日の分数）を出します。週は月曜日から始まります。</Text>
        <Text style={[styles.hint, styles.subFieldGap]}>学ぶ曜日</Text>
        <WeekdaySelector
          weekdays={convertStudyWeekdaysToIsoWeekdays(plan.weekdays)}
          onToggle={(isoWeekday) => {
            setPlan({ ...plan, weekdays: toggleStudyWeekday(plan.weekdays, isoWeekday) })
            markEdited()
          }}
        />
        <Text style={[styles.hint, styles.subFieldGap]}>1 日の分数</Text>
        <View style={styles.segment}>
          <Segment
            options={DAILY_MINUTES_OPTIONS}
            value={plan.dailyMinutes}
            onChange={(dailyMinutes) => {
              setPlan({ ...plan, dailyMinutes })
              markEdited()
            }}
          />
        </View>
        <Text style={styles.weeklyPlan}>
          {plan.weekdays.length === 0 ? "予定なし（曜日を選ぶと、マイページに週の目標を出します）" : formatWeeklyStudyPlan(plan)}
        </Text>

        <View style={styles.submit}>
          <PrimaryButton isDisabled={isSaving} label={isSaving ? "保存しています…" : "保存"} onPress={() => void saveGoal()} />
        </View>
        {saveState.kind === "saved" && <Text accessibilityLiveRegion="polite" style={styles.saved}>保存しました</Text>}
        {saveState.kind === "error" && <Text accessibilityLiveRegion="polite" style={styles.error}>{saveState.message}</Text>}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  body: {
    padding: 16,
  },
  counter: {
    color: THEME_COLORS.fgFaint,
    fontSize: 12,
    fontVariant: ["tabular-nums"],
  },
  counterOver: {
    color: THEME_COLORS.wrong,
  },
  error: {
    color: THEME_COLORS.wrong,
    fontSize: 13,
    marginTop: 8,
  },
  fieldGap: {
    marginTop: 16,
  },
  hint: {
    color: THEME_COLORS.fgMuted,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 3,
  },
  input: {
    backgroundColor: THEME_COLORS.canvas,
    borderColor: THEME_COLORS.lineStrong,
    borderRadius: 10,
    borderWidth: 1,
    color: THEME_COLORS.fg,
    fontSize: 15,
    marginTop: 6,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  label: {
    color: THEME_COLORS.fg,
    fontSize: 14,
  },
  rowBetween: {
    alignItems: "baseline",
    flexDirection: "row",
    gap: 12,
    justifyContent: "space-between",
  },
  saved: {
    color: THEME_COLORS.correct,
    fontSize: 13,
    marginTop: 8,
  },
  segment: {
    marginTop: 8,
  },
  subFieldGap: {
    marginTop: 12,
  },
  submit: {
    marginTop: 18,
  },
  textArea: {
    lineHeight: 22,
    minHeight: 76,
    textAlignVertical: "top",
  },
  weeklyPlan: {
    color: THEME_COLORS.fg,
    fontSize: 14,
    marginTop: 16,
  },
})
