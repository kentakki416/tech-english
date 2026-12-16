import { Pressable, StyleSheet, Text, View } from "react-native"

import { MIN_TOUCH_SIZE, THEME_COLORS } from "@/const/design-theme"

/**
 * 「訳」の枠の見た目の幅と高さ
 */
const BUTTON_WIDTH = 24
const BUTTON_HEIGHT = 22

/**
 * 設問の和訳を出す・隠す「訳」のボタンを表示する。見た目は段落の「訳」と同じで、和訳を出している間は琥珀色にする。押すと onToggle を呼ぶ
 */
export function QuestionTranslationToggle({
  isTranslated,
  onToggle,
}: {
  isTranslated: boolean
  onToggle: () => void
}) {
  return (
    <Pressable
      accessibilityLabel={isTranslated ? "設問の和訳を隠す" : "設問の和訳を表示"}
      accessibilityRole="button"
      accessibilityState={{ selected: isTranslated }}
      style={styles.touchArea}
      onPress={onToggle}
    >
      <View style={[styles.button, isTranslated && styles.buttonActive]}>
        <Text style={[styles.text, isTranslated && styles.textActive]}>訳</Text>
      </View>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  /**
   * 段落の「訳」と違い薄くしない（設問は 1 つずつしか見えず、置き場所を探させないため）
   */
  button: {
    alignItems: "center",
    borderColor: THEME_COLORS.lineStrong,
    borderRadius: 4,
    borderWidth: 1,
    height: BUTTON_HEIGHT,
    justifyContent: "center",
    width: BUTTON_WIDTH,
  },
  buttonActive: {
    backgroundColor: THEME_COLORS.amberWash,
    borderColor: "rgba(243, 178, 76, 0.5)",
  },
  text: {
    color: THEME_COLORS.fgMuted,
    fontSize: 11,
  },
  textActive: {
    color: THEME_COLORS.amber,
  },
  /**
   * 並びの中では枠の大きさだけを占め、押せる範囲のはみ出した分は周りに重ねる
   */
  touchArea: {
    alignItems: "center",
    height: MIN_TOUCH_SIZE,
    justifyContent: "center",
    marginHorizontal: -(MIN_TOUCH_SIZE - BUTTON_WIDTH) / 2,
    marginVertical: -(MIN_TOUCH_SIZE - BUTTON_HEIGHT) / 2,
    width: MIN_TOUCH_SIZE,
  },
})
