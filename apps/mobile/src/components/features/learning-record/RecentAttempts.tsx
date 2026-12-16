import { Pressable, StyleSheet, Text, View } from "react-native"

import type { LearningRecordAttemptResponse } from "@repo/api-schema"

import { appStyles } from "@/components/ui/app-styles"
import { ScoreSquares } from "@/components/ui/ScoreSquares"
import { MIN_TOUCH_SIZE, THEME_COLORS, THEME_FONTS } from "@/const/design-theme"
import { formatSeconds } from "@/libs/format"

/**
 * 「すべて見る」の文字の行の高さ
 */
const SHOW_ALL_LINE_HEIGHT = 18

/**
 * 最近の挑戦を、問題のタイトル・正答数の四角と「正答数 / 問題数」・かかった時間の行で表示する。
 * 行を押すとその挑戦の ID で onPressAttempt を、「すべて見る」を押すと onShowAll を呼ぶ
 */
export function RecentAttempts({
  attempts,
  onPressAttempt,
  onShowAll,
}: {
  attempts: LearningRecordAttemptResponse[]
  onPressAttempt: (id: number) => void
  onShowAll: () => void
}) {
  return (
    <View style={styles.section}>
      <View style={styles.rowBetween}>
        <Text style={appStyles.caption}>最近の挑戦</Text>
        <Pressable accessibilityRole="button" style={styles.showAllTouchArea} onPress={onShowAll}>
          <Text style={[appStyles.caption, styles.showAllText]}>すべて見る</Text>
        </Pressable>
      </View>
      {attempts.map(attempt => (
        <Pressable
          key={attempt.id}
          accessibilityRole="button"
          style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
          onPress={() => onPressAttempt(attempt.id)}
        >
          <Text numberOfLines={1} style={styles.title}>{attempt.title}</Text>
          <View style={styles.meta}>
            <ScoreSquares results={Array.from({ length: attempt.question_count }, (_, index) => index < attempt.correct_count)} />
            <Text style={appStyles.caption}>{attempt.correct_count} / {attempt.question_count}</Text>
            <Text style={[appStyles.caption, styles.elapsed]}>{formatSeconds(attempt.elapsed_seconds)}</Text>
          </View>
        </Pressable>
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  elapsed: {
    marginLeft: "auto",
  },
  meta: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
    marginTop: 4,
  },
  row: {
    borderColor: THEME_COLORS.line,
    borderTopWidth: StyleSheet.hairlineWidth,
    marginTop: 10,
    paddingTop: 10,
  },
  /**
   * 「すべて見る」の押せる範囲が下の挑戦の行にはみ出すので、挑戦の行より上に重ねる
   */
  rowBetween: {
    alignItems: "baseline",
    flexDirection: "row",
    justifyContent: "space-between",
    zIndex: 1,
  },
  rowPressed: {
    opacity: 0.7,
  },
  section: {
    padding: 16,
  },
  showAllText: {
    lineHeight: SHOW_ALL_LINE_HEIGHT,
  },
  /**
   * 並びの中では文字の高さだけを占め、押せる範囲のはみ出した分は上下に重ねる
   */
  showAllTouchArea: {
    alignItems: "flex-end",
    height: MIN_TOUCH_SIZE,
    justifyContent: "center",
    marginVertical: -(MIN_TOUCH_SIZE - SHOW_ALL_LINE_HEIGHT) / 2,
    minWidth: MIN_TOUCH_SIZE,
  },
  title: {
    color: THEME_COLORS.fg,
    fontFamily: THEME_FONTS.reading,
    fontSize: 15,
  },
})
