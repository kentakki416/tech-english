import { Pressable, StyleSheet, Text, View } from "react-native"

import type { GetUserStatsResponse } from "@repo/api-schema"

import { appStyles } from "@/components/ui/app-styles"
import { MIN_TOUCH_SIZE, THEME_COLORS } from "@/const/design-theme"

type GoalProgress = NonNullable<GetUserStatsResponse["goal"]>

/**
 * 週の目標の線を目標値の数だけ並べる上限（問題数のとき）。超えたら 1 本の線を進捗の割合で塗る（web と同じ）
 */
const SEGMENTED_TARGET_MAX = 10

/**
 * 「編集」と「目標を設定する」の文字の行の高さ
 */
const EDIT_LINE_HEIGHT = 18
const LINK_LINE_HEIGHT = 21

/**
 * 「目標を設定する」の上の間
 */
const LINK_MARGIN_TOP = 10

/**
 * 目標に、目標の文・目標日・週の目標のどれかが入っているか。どれも空なら目標が無いのと同じに扱う（設定画面ですべて空欄にして保存した場合）
 */
const hasGoalContent = (goal: GoalProgress): boolean =>
  goal.goal_text !== null || goal.target_date !== null || goal.weekly_metric !== null

/**
 * 今週の目標の進捗（「今週 2 / 5 問」・進捗の線・達成したか、あといくつか）を表示する。週の目標が無ければ何も出さない
 */
function WeeklyProgress({ goal }: { goal: GoalProgress }) {
  const { is_weekly_achieved: isAchieved, weekly_metric: metric, weekly_progress: progress, weekly_target: target } = goal
  if (metric === null || target === null || progress === null) return null

  const unit = metric === "passages" ? "問" : "分"
  const isSegmented = metric === "passages" && target <= SEGMENTED_TARGET_MAX

  return (
    <>
      <View style={styles.weekHeader}>
        <Text style={appStyles.caption}>今週</Text>
        <Text style={styles.weekValue}>{progress} / {target} {unit}</Text>
      </View>
      {isSegmented ? (
        <View style={styles.weekBars}>
          {Array.from({ length: target }, (_, index) => (
            <View key={index} style={[styles.weekBar, { backgroundColor: index < progress ? THEME_COLORS.amber : THEME_COLORS.heat0 }]} />
          ))}
        </View>
      ) : (
        <View style={styles.weekTrack}>
          <View style={[styles.weekFill, { width: `${Math.min(progress / target, 1) * 100}%` }]} />
        </View>
      )}
      <Text style={[styles.faintText, isAchieved && styles.achieved]}>
        {isAchieved ? "今週の目標を達成しました。" : `あと ${target - progress} ${unit}で今週の目標を達成します。`}
      </Text>
    </>
  )
}

/**
 * 目標の区画に、目標の文・目標日までの残り日数・今週の進捗を表示し、目標が無ければ「目標を設定する」を出す。「編集」「目標を設定する」を押すと onEdit を呼ぶ
 */
export function GoalPanel({ goal, onEdit }: { goal: GetUserStatsResponse["goal"], onEdit: () => void }) {
  return (
    <View style={styles.section}>
      <View style={styles.rowBetween}>
        <Text style={appStyles.caption}>目標</Text>
        <Pressable accessibilityRole="button" style={styles.editTouchArea} onPress={onEdit}>
          <Text style={[appStyles.caption, styles.editText]}>編集</Text>
        </Pressable>
      </View>
      {goal === null || !hasGoalContent(goal) ? (
        <>
          <Text style={styles.faintText}>目標はまだありません。</Text>
          <Pressable accessibilityRole="button" style={styles.linkTouchArea} onPress={onEdit}>
            <Text style={styles.link}>目標を設定する</Text>
          </Pressable>
        </>
      ) : (
        <>
          {goal.goal_text !== null && <Text style={styles.goalText}>{goal.goal_text}</Text>}
          {goal.target_date !== null && (
            <Text style={[appStyles.caption, styles.targetDate]}>
              {goal.target_date.replaceAll("-", "/")} まで{" "}
              <Text style={styles.daysLeft}>
                {goal.days_left !== null && goal.days_left >= 0 ? `あと ${goal.days_left} 日` : "目標日を過ぎています"}
              </Text>
            </Text>
          )}
          <WeeklyProgress goal={goal} />
        </>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  achieved: {
    color: THEME_COLORS.amber,
  },
  daysLeft: {
    color: THEME_COLORS.fg,
  },
  editText: {
    lineHeight: EDIT_LINE_HEIGHT,
  },
  /**
   * 並びの中では文字の高さだけを占め、押せる範囲のはみ出した分は上下に重ねる
   */
  editTouchArea: {
    alignItems: "flex-end",
    height: MIN_TOUCH_SIZE,
    justifyContent: "center",
    marginVertical: -(MIN_TOUCH_SIZE - EDIT_LINE_HEIGHT) / 2,
    minWidth: MIN_TOUCH_SIZE,
  },
  faintText: {
    color: THEME_COLORS.fgFaint,
    fontSize: 12,
    marginTop: 8,
  },
  goalText: {
    color: THEME_COLORS.fg,
    fontSize: 15,
    lineHeight: 23,
    marginTop: 8,
  },
  link: {
    color: THEME_COLORS.amber,
    fontSize: 14,
    lineHeight: LINK_LINE_HEIGHT,
  },
  /**
   * 並びの中では上の間と文字の高さだけを占め、押せる範囲のはみ出した分は上下に重ねる
   */
  linkTouchArea: {
    height: MIN_TOUCH_SIZE,
    justifyContent: "center",
    marginBottom: -(MIN_TOUCH_SIZE - LINK_LINE_HEIGHT) / 2,
    marginTop: LINK_MARGIN_TOP - (MIN_TOUCH_SIZE - LINK_LINE_HEIGHT) / 2,
  },
  /**
   * 「編集」の押せる範囲が下の行にはみ出すので、下の行より上に重ねる
   */
  rowBetween: {
    alignItems: "baseline",
    flexDirection: "row",
    justifyContent: "space-between",
    zIndex: 1,
  },
  section: {
    padding: 16,
  },
  targetDate: {
    marginTop: 4,
  },
  weekBar: {
    borderRadius: 3,
    flex: 1,
    height: 6,
  },
  weekBars: {
    flexDirection: "row",
    gap: 4,
    marginTop: 8,
  },
  weekFill: {
    backgroundColor: THEME_COLORS.amber,
    borderRadius: 3,
    height: 6,
  },
  weekHeader: {
    alignItems: "baseline",
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 16,
  },
  weekTrack: {
    backgroundColor: THEME_COLORS.heat0,
    borderRadius: 3,
    height: 6,
    marginTop: 8,
  },
  weekValue: {
    color: THEME_COLORS.fg,
    fontSize: 14,
    fontVariant: ["tabular-nums"],
  },
})
