import { Ionicons } from "@expo/vector-icons"
import { useRouter } from "expo-router"
import { Pressable, StyleSheet, Text, View } from "react-native"

import { MIN_TOUCH_SIZE, THEME_COLORS } from "@/const/design-theme"

/**
 * 結果画面の上に「読解の一覧」と「マイページへ」のボタンを表示する。押すと、スタックにあるタブまで戻してそのタブを開く
 */
export function ResultTopBar() {
  const router = useRouter()

  return (
    <View style={styles.bar}>
      <Pressable accessibilityRole="button" style={styles.back} onPress={() => router.dismissTo("/passages")}>
        <Ionicons color={THEME_COLORS.fgMuted} name="chevron-back" size={18} />
        <Text style={styles.text}>読解の一覧</Text>
      </Pressable>
      <Pressable accessibilityRole="button" style={styles.home} onPress={() => router.dismissTo("/")}>
        <Text style={styles.text}>マイページへ</Text>
      </Pressable>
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
  bar: {
    alignItems: "center",
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: THEME_COLORS.line,
    flexDirection: "row",
    height: 52,
    justifyContent: "space-between",
    paddingHorizontal: 14,
  },
  home: {
    height: MIN_TOUCH_SIZE,
    justifyContent: "center",
  },
  text: {
    color: THEME_COLORS.fgMuted,
    fontSize: 14,
  },
})
