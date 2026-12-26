import { Ionicons } from "@expo/vector-icons"
import { useMemo } from "react"
import { Pressable, StyleSheet, Text, View } from "react-native"

import type { AttemptBlock } from "@repo/api-schema"

import { MIN_TOUCH_SIZE, THEME_COLORS, THEME_FONTS } from "@/const/design-theme"
import type { ReadAloudRate } from "@/features/read-aloud/read-aloud-rate"
import type { ReadAloudAvailability, ReadAloudPlayback } from "@/features/read-aloud/use-read-aloud"

export const READ_ALOUD_BAR_HEIGHT = 52

/**
 * ミニプレーヤーと、下の区画（閉じた設問シート・結果画面の下端の操作）・上の単語のカードとの間
 */
export const READ_ALOUD_BAR_GAP = 12

/**
 * ミニプレーヤーが本文の下端で占める高さ（下の間 + 高さ + 上の間）。本文の下の余白と単語のカードの位置に足す
 */
export const READ_ALOUD_BAR_SPACE = READ_ALOUD_BAR_GAP + READ_ALOUD_BAR_HEIGHT + READ_ALOUD_BAR_GAP

/**
 * 再生ボタンの丸の大きさ
 */
const PLAY_BUTTON_SIZE = 36

/**
 * 停止のボタンが並びの中で占める幅と高さ
 */
const STOP_BUTTON_WIDTH = 28
const STOP_BUTTON_HEIGHT = 32

/**
 * 再生速度のボタンの枠の高さ
 */
const RATE_BUTTON_HEIGHT = 30

/**
 * 「読み上げ中の位置に戻る」の見た目の高さと、下のミニプレーヤーとの間
 */
const RETURN_BUTTON_HEIGHT = 32
const RETURN_BUTTON_GAP = 8

const UNAVAILABLE_MESSAGES: Record<Extract<ReadAloudAvailability, "failed" | "pending">, string> = {
  failed: "この問題の読み上げは利用できません",
  pending: "読み上げの音声を準備中です",
}

/**
 * 読み上げのミニプレーヤーを表示する。再生・一時停止（onToggle）・停止（onStop）・再生速度（onRateCycle）のボタンと、読み上げ中の段落・進み具合の線を出す。
 * 速度はメニューを開かず、押すたびに切り替わる。速度を変えられない（canChangeRate が false）ときは速度のボタンを出さない。
 * 音声の準備中・利用できないときは、その案内だけを出す
 */
export function ReadAloudBar({
  availability,
  blocks,
  canChangeRate,
  playback,
  progress,
  rate,
  onRateCycle,
  onStop,
  onToggle,
}: {
  availability: ReadAloudAvailability
  blocks: AttemptBlock[]
  canChangeRate: boolean
  playback: ReadAloudPlayback | null
  progress: number
  rate: ReadAloudRate
  onRateCycle: () => void
  onStop: () => void
  onToggle: () => void
}) {
  const paragraphCount = useMemo(() => blocks.filter(block => block.paragraph_number !== null).length, [blocks])

  if (availability === "pending" || availability === "failed") {
    return (
      <View style={[styles.bar, styles.barUnavailable]}>
        <View style={[styles.playButton, styles.playButtonUnavailable]}>
          <Ionicons color={THEME_COLORS.fgFaint} name="play" size={14} style={styles.playIcon} />
        </View>
        <Text style={styles.unavailableText}>{UNAVAILABLE_MESSAGES[availability]}</Text>
      </View>
    )
  }

  const isActive = playback !== null
  const isPlaying = playback?.isPlaying ?? false
  const isLoading = availability === "loading"
  const paragraphNumber = playback ? (blocks[playback.blockIndex]?.paragraph_number ?? null) : null
  const playbackLabel = availability === "error"
    ? "読み上げを読み込めませんでした"
    : !isActive
      ? "全文を読み上げ"
      : paragraphNumber === null
        ? "見出し"
        : `段落 ${paragraphNumber} / ${paragraphCount}`

  return (
    <View style={styles.bar}>
      <Pressable
        accessibilityLabel={isPlaying ? "読み上げを一時停止" : isActive ? "読み上げを再開" : "全文を読み上げ"}
        accessibilityRole="button"
        accessibilityState={{ disabled: isLoading }}
        disabled={isLoading}
        style={styles.playTouchArea}
        onPress={onToggle}
      >
        {({ pressed }) => (
          <View style={[styles.playButton, pressed && styles.playButtonPressed, isLoading && styles.playButtonLoading]}>
            <Ionicons color={THEME_COLORS.amberInk} name={isPlaying ? "pause" : "play"} size={14} style={isPlaying ? undefined : styles.playIcon} />
          </View>
        )}
      </Pressable>

      <View style={styles.labels}>
        <Text numberOfLines={1} style={styles.label}>{playbackLabel}</Text>
        {isActive && <Text style={styles.subLabel}>{playback.mode === "all" ? "全文" : "この段落だけ"}</Text>}
      </View>

      <View style={styles.track}>
        <View style={[styles.trackFill, { width: `${progress * 100}%` }]} />
      </View>

      {isActive && (
        <Pressable accessibilityLabel="読み上げを停止" accessibilityRole="button" style={styles.stopTouchArea} onPress={onStop}>
          <Ionicons color={THEME_COLORS.fgMuted} name="stop" size={13} />
        </Pressable>
      )}
      {canChangeRate && (
        <Pressable
          accessibilityLabel={`再生速度 ${rate} 倍。押すと切り替え`}
          accessibilityRole="button"
          style={styles.rateTouchArea}
          onPress={onRateCycle}
        >
          <View style={styles.rateButton}>
            <Text style={styles.rateText}>{rate}x</Text>
          </View>
        </Pressable>
      )}
    </View>
  )
}

/**
 * 「読み上げ中の位置に戻る」のボタンを表示し、押すと onPress を呼ぶ
 */
export function ReturnToReadingButton({ onPress }: { onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" style={styles.returnTouchArea} onPress={onPress}>
      <View style={styles.returnButton}>
        <Ionicons color={THEME_COLORS.amber} name="arrow-down" size={13} />
        <Text style={styles.returnText}>読み上げ中の位置に戻る</Text>
      </View>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  bar: {
    alignItems: "center",
    backgroundColor: "rgba(32, 39, 54, 0.97)",
    borderColor: THEME_COLORS.lineStrong,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: "row",
    gap: 10,
    height: READ_ALOUD_BAR_HEIGHT,
    paddingHorizontal: 8,
    shadowColor: "#000",
    shadowOffset: { height: 8, width: 0 },
    shadowOpacity: 0.35,
    shadowRadius: 18,
  },
  barUnavailable: {
    borderColor: THEME_COLORS.line,
    paddingRight: 14,
  },
  label: {
    color: THEME_COLORS.fg,
    fontSize: 13,
  },
  labels: {
    flexShrink: 0,
    maxWidth: 200,
  },
  playButton: {
    alignItems: "center",
    backgroundColor: THEME_COLORS.amber,
    borderRadius: PLAY_BUTTON_SIZE / 2,
    height: PLAY_BUTTON_SIZE,
    justifyContent: "center",
    width: PLAY_BUTTON_SIZE,
  },
  playButtonLoading: {
    opacity: 0.5,
  },
  playButtonPressed: {
    backgroundColor: THEME_COLORS.amberBright,
  },
  playButtonUnavailable: {
    backgroundColor: THEME_COLORS.line,
  },
  /**
   * 再生の三角は見た目の重心が左に寄るので少し右へ
   */
  playIcon: {
    marginLeft: 2,
  },
  /**
   * 並びの中では PLAY_BUTTON_SIZE 四方を占め、押せる範囲のはみ出した分は周りに重ねる
   */
  playTouchArea: {
    alignItems: "center",
    height: MIN_TOUCH_SIZE,
    justifyContent: "center",
    margin: -(MIN_TOUCH_SIZE - PLAY_BUTTON_SIZE) / 2,
    width: MIN_TOUCH_SIZE,
  },
  rateButton: {
    alignItems: "center",
    borderColor: THEME_COLORS.line,
    borderRadius: 8,
    borderWidth: 1,
    height: RATE_BUTTON_HEIGHT,
    justifyContent: "center",
    minWidth: 46,
    paddingHorizontal: 6,
  },
  rateText: {
    color: THEME_COLORS.fgMuted,
    fontFamily: THEME_FONTS.code,
    fontSize: 12,
  },
  /**
   * 並びの中では RATE_BUTTON_HEIGHT の高さを占め、押せる範囲のはみ出した分は上下に重ねる
   */
  rateTouchArea: {
    height: MIN_TOUCH_SIZE,
    justifyContent: "center",
    marginVertical: -(MIN_TOUCH_SIZE - RATE_BUTTON_HEIGHT) / 2,
  },
  returnButton: {
    alignItems: "center",
    backgroundColor: "rgba(32, 39, 54, 0.97)",
    borderColor: "rgba(243, 178, 76, 0.4)",
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: "row",
    gap: 6,
    height: RETURN_BUTTON_HEIGHT,
    paddingHorizontal: 12,
  },
  returnText: {
    color: THEME_COLORS.amber,
    fontSize: 12,
  },
  /**
   * 見た目とミニプレーヤーの間を RETURN_BUTTON_GAP にし、押せる範囲の下のはみ出した分をその間に重ねる。
   * 上は負の margin で打ち消さない（親の外に出た範囲は Android で押せないことがあるため。親は下端で位置を決めるので、見た目の位置は変わらない）
   */
  returnTouchArea: {
    alignSelf: "center",
    height: MIN_TOUCH_SIZE,
    justifyContent: "center",
    marginBottom: RETURN_BUTTON_GAP - (MIN_TOUCH_SIZE - RETURN_BUTTON_HEIGHT) / 2,
  },
  /**
   * 並びの中では STOP_BUTTON_WIDTH × STOP_BUTTON_HEIGHT を占め、押せる範囲のはみ出した分は周りに重ねる
   */
  stopTouchArea: {
    alignItems: "center",
    height: MIN_TOUCH_SIZE,
    justifyContent: "center",
    marginHorizontal: -(MIN_TOUCH_SIZE - STOP_BUTTON_WIDTH) / 2,
    marginVertical: -(MIN_TOUCH_SIZE - STOP_BUTTON_HEIGHT) / 2,
    width: MIN_TOUCH_SIZE,
  },
  subLabel: {
    color: THEME_COLORS.fgFaint,
    fontSize: 11,
  },
  track: {
    backgroundColor: THEME_COLORS.line,
    borderRadius: 2,
    flex: 1,
    height: 4,
    minWidth: 32,
    overflow: "hidden",
  },
  trackFill: {
    backgroundColor: "rgba(243, 178, 76, 0.8)",
    height: "100%",
  },
  unavailableText: {
    color: THEME_COLORS.fgMuted,
    flexShrink: 1,
    fontSize: 13,
  },
})
