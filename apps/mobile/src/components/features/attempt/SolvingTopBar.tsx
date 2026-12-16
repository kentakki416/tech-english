import { Ionicons } from "@expo/vector-icons"
import { Pressable, StyleSheet, Text, View } from "react-native"

import { SoundEffectToggle } from "@/components/ui/SoundEffectToggle"
import { MIN_TOUCH_SIZE, THEME_COLORS } from "@/const/design-theme"
import { formatSeconds } from "@/libs/format"

/**
 * 残り時間の状態。残りが制限時間の 20% 以下で warning、0 未満で overtime（0 になっても止めずに超過を数える）
 */
export type TimerPhase = "normal" | "overtime" | "warning"

const WARNING_RATIO = 0.2

/**
 * 残り秒数と制限時間から、タイマーの表示の状態（TimerPhase）を決める
 */
export const determineTimerPhase = (remainingSeconds: number, timeLimitSeconds: number): TimerPhase =>
  remainingSeconds < 0 ? "overtime" : remainingSeconds <= timeLimitSeconds * WARNING_RATIO ? "warning" : "normal"

const TIMER_COLORS: Record<TimerPhase, string> = {
  normal: THEME_COLORS.fg,
  overtime: THEME_COLORS.wrong,
  warning: THEME_COLORS.amber,
}

const PROGRESS_COLORS: Record<TimerPhase, string> = {
  normal: "rgba(243, 178, 76, 0.7)",
  overtime: THEME_COLORS.wrong,
  warning: THEME_COLORS.amberBright,
}

/**
 * 効果音・「全文訳」・一時停止のボタンが並びの中で占める大きさ（効果音と一時停止は四方、「全文訳」は高さ）
 */
const TOOL_BUTTON_SIZE = 32

/**
 * 解答画面の上部バーに、残り時間（過ぎたら超過）とその割合のバー、「中断」・効果音・「全文訳」・一時停止のボタンを表示する。
 * ボタンはそれぞれ onInterrupt・onToggleSound・onToggleAllTranslations・onTogglePause を呼び、一時停止中は「全文訳」を押せない
 */
export function SolvingTopBar({
  isPaused,
  isSoundEnabled,
  isTimerPending,
  remainingSeconds,
  showAllTranslations,
  timeLimitSeconds,
  onInterrupt,
  onToggleAllTranslations,
  onTogglePause,
  onToggleSound,
}: {
  isPaused: boolean
  isSoundEnabled: boolean
  isTimerPending: boolean
  remainingSeconds: number
  showAllTranslations: boolean
  timeLimitSeconds: number
  onInterrupt: () => void
  onToggleAllTranslations: () => void
  onTogglePause: () => void
  onToggleSound: () => void
}) {
  const timerPhase = determineTimerPhase(remainingSeconds, timeLimitSeconds)
  const isOvertime = timerPhase === "overtime"
  const remainingRatio = timeLimitSeconds > 0 ? Math.max(0, Math.min(1, remainingSeconds / timeLimitSeconds)) : 0

  return (
    <View>
      <View style={styles.bar}>
        <Pressable
          accessibilityHint="途中経過はこの端末に保存され、24 時間以内なら再開できます"
          accessibilityRole="button"
          style={styles.back}
          onPress={onInterrupt}
        >
          <Ionicons color={THEME_COLORS.fgMuted} name="chevron-back" size={18} />
          <Text style={styles.backText}>中断</Text>
        </Pressable>
        <View accessibilityRole="timer" style={styles.timer}>
          <Text style={styles.timerLabel}>{isOvertime ? "超過" : "残り"}</Text>
          {/**
            * isTimerPending の間（端末の経過を戻す前）は数字を出さない（保存していた値に飛ぶのを見せない）
            */}
          <Text style={[styles.timerValue, { color: TIMER_COLORS[timerPhase] }, isTimerPending && styles.hidden]}>
            {isOvertime ? `+${formatSeconds(-remainingSeconds)}` : formatSeconds(remainingSeconds)}
          </Text>
        </View>
        <SoundEffectToggle isEnabled={isSoundEnabled} style={styles.soundButton} onToggle={onToggleSound} />
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: isPaused, selected: showAllTranslations }}
          disabled={isPaused}
          style={[styles.toolTouchArea, isPaused && styles.disabled]}
          onPress={onToggleAllTranslations}
        >
          <View style={[styles.toolButton, showAllTranslations && styles.toolButtonActive]}>
            <Text style={[styles.toolText, showAllTranslations && styles.toolTextActive]}>全文訳</Text>
          </View>
        </Pressable>
        <Pressable
          accessibilityLabel={isPaused ? "再開する" : "一時停止"}
          accessibilityRole="button"
          style={styles.iconTouchArea}
          onPress={onTogglePause}
        >
          <View style={[styles.iconButton, isPaused && styles.iconButtonActive]}>
            <Ionicons color={THEME_COLORS.fgMuted} name={isPaused ? "play" : "pause"} size={14} />
          </View>
        </Pressable>
      </View>
      <View style={styles.progressTrack}>
        {!isTimerPending && (
          <View
            style={[
              styles.progressFill,
              { backgroundColor: PROGRESS_COLORS[timerPhase], width: isOvertime ? "100%" : `${remainingRatio * 100}%` },
            ]}
          />
        )}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  back: {
    alignItems: "center",
    flexDirection: "row",
    gap: 2,
    height: MIN_TOUCH_SIZE,
  },
  backText: {
    color: THEME_COLORS.fgMuted,
    fontSize: 14,
  },
  bar: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
    height: 56,
    paddingHorizontal: 14,
  },
  disabled: {
    opacity: 0.4,
  },
  hidden: {
    opacity: 0,
  },
  iconButton: {
    alignItems: "center",
    borderColor: THEME_COLORS.line,
    borderRadius: 8,
    borderWidth: 1,
    height: TOOL_BUTTON_SIZE,
    justifyContent: "center",
    width: TOOL_BUTTON_SIZE,
  },
  iconButtonActive: {
    backgroundColor: THEME_COLORS.raised,
    borderColor: THEME_COLORS.lineStrong,
  },
  /**
   * 並びの中では TOOL_BUTTON_SIZE 四方を占め、押せる範囲のはみ出した分は周りに重ねる
   */
  iconTouchArea: {
    alignItems: "center",
    height: MIN_TOUCH_SIZE,
    justifyContent: "center",
    margin: -(MIN_TOUCH_SIZE - TOOL_BUTTON_SIZE) / 2,
    width: MIN_TOUCH_SIZE,
  },
  progressFill: {
    height: 2,
  },
  progressTrack: {
    backgroundColor: THEME_COLORS.line,
    height: 2,
  },
  /**
   * 並びの中では TOOL_BUTTON_SIZE の幅を占める
   */
  soundButton: {
    marginHorizontal: -(MIN_TOUCH_SIZE - TOOL_BUTTON_SIZE) / 2,
  },
  timer: {
    alignItems: "baseline",
    flexDirection: "row",
    gap: 5,
    marginLeft: "auto",
  },
  timerLabel: {
    color: THEME_COLORS.fgMuted,
    fontSize: 11,
  },
  timerValue: {
    fontSize: 18,
    fontVariant: ["tabular-nums"],
    fontWeight: "600",
  },
  toolButton: {
    borderColor: THEME_COLORS.line,
    borderRadius: 8,
    borderWidth: 1,
    height: TOOL_BUTTON_SIZE,
    justifyContent: "center",
    paddingHorizontal: 10,
  },
  toolButtonActive: {
    backgroundColor: THEME_COLORS.amberWash,
    borderColor: "rgba(243, 178, 76, 0.6)",
  },
  /**
   * 並びの中では TOOL_BUTTON_SIZE の高さを占め、押せる範囲のはみ出した分は上下に重ねる
   */
  toolTouchArea: {
    height: MIN_TOUCH_SIZE,
    justifyContent: "center",
    marginVertical: -(MIN_TOUCH_SIZE - TOOL_BUTTON_SIZE) / 2,
  },
  toolText: {
    color: THEME_COLORS.fgMuted,
    fontSize: 13,
  },
  toolTextActive: {
    color: THEME_COLORS.amber,
  },
})
