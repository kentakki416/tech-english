import { Ionicons } from "@expo/vector-icons"
import { Pressable, type StyleProp, StyleSheet, type ViewStyle } from "react-native"

import { MIN_TOUCH_SIZE, THEME_COLORS } from "@/const/design-theme"

const ICON_SIZE = 20

/**
 * 効果音のオン / オフを切り替えるアイコンを表示する。オンの間はスピーカー、オフの間は消音のアイコンにし、押すと onToggle を呼ぶ。
 * 押せる範囲は MIN_TOUCH_SIZE 四方で、並びの中ではアイコンの大きさだけを占める（style のマージンで占める幅を変えられる）
 */
export function SoundEffectToggle({
  isEnabled,
  style,
  onToggle,
}: {
  isEnabled: boolean
  style?: StyleProp<ViewStyle>
  onToggle: () => void
}) {
  return (
    <Pressable
      /**
       * アイコンだけなので、読み上げには押すと何が起きるかを伝える
       */
      accessibilityLabel={isEnabled ? "効果音をオフにする" : "効果音をオンにする"}
      accessibilityRole="button"
      style={[styles.touchArea, style]}
      onPress={onToggle}
    >
      <Ionicons color={THEME_COLORS.fgMuted} name={isEnabled ? "volume-high-outline" : "volume-mute-outline"} size={ICON_SIZE} />
    </Pressable>
  )
}

const styles = StyleSheet.create({
  touchArea: {
    alignItems: "center",
    height: MIN_TOUCH_SIZE,
    justifyContent: "center",
    margin: -(MIN_TOUCH_SIZE - ICON_SIZE) / 2,
    width: MIN_TOUCH_SIZE,
  },
})
