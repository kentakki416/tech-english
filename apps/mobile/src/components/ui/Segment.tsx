import { Pressable, StyleSheet, Text, View } from "react-native"

import { MIN_TOUCH_SIZE, THEME_COLORS } from "@/const/design-theme"

const PILL_HEIGHT = 28

const FRAME_BORDER_WIDTH = 1

/**
 * 枠の線と選択肢の地の間の余白
 */
const FRAME_PADDING = 2

/**
 * 見た目の枠の上下を、押せる範囲（MIN_TOUCH_SIZE）の上下の端から内側へずらす幅
 */
const FRAME_INSET = (MIN_TOUCH_SIZE - (PILL_HEIGHT + (FRAME_PADDING + FRAME_BORDER_WIDTH) * 2)) / 2

/**
 * options から 1 つを選ぶ切り替えを表示する。value の選択肢を明るく塗り、選択肢を押すとその key で onChange を呼ぶ。
 * 選択肢の押せる範囲の高さは MIN_TOUCH_SIZE で、見た目の枠より高い
 */
export function Segment<T extends number | string>({ options, value, onChange }: { options: { key: T, label: string }[], value: T, onChange: (value: T) => void }) {
  return (
    <View style={styles.segment}>
      {/**
        * 枠は押せる範囲より低く見せる。枠を選択肢の親にすると選択肢が枠の高さに収まるので、後ろに重ねて描く
        */}
      <View style={styles.frame} />
      {options.map(option => (
        <Pressable
          key={option.key}
          accessibilityRole="button"
          accessibilityState={{ selected: option.key === value }}
          onPress={() => onChange(option.key)}
          style={styles.item}
        >
          <View style={[styles.pill, option.key === value && styles.pillActive]}>
            <Text style={[styles.text, option.key === value && styles.textActive]}>{option.label}</Text>
          </View>
        </Pressable>
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  frame: {
    borderColor: THEME_COLORS.line,
    borderRadius: 8,
    borderWidth: FRAME_BORDER_WIDTH,
    bottom: FRAME_INSET,
    left: 0,
    position: "absolute",
    right: 0,
    top: FRAME_INSET,
  },
  item: {
    height: MIN_TOUCH_SIZE,
    justifyContent: "center",
  },
  pill: {
    borderRadius: 6,
    height: PILL_HEIGHT,
    justifyContent: "center",
    paddingHorizontal: 12,
  },
  pillActive: {
    backgroundColor: THEME_COLORS.raised,
  },
  segment: {
    flexDirection: "row",
    paddingHorizontal: FRAME_PADDING + FRAME_BORDER_WIDTH,
  },
  text: {
    color: THEME_COLORS.fgMuted,
    fontSize: 13,
  },
  textActive: {
    color: THEME_COLORS.fg,
  },
})
