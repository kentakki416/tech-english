import { StyleSheet, Text, View } from "react-native"

import { PrimaryButton } from "@/components/ui/PrimaryButton"
import { THEME_COLORS } from "@/const/design-theme"

/**
 * 解答の一時停止中に、置いた区画を不透明に覆って中身を隠し、「一時停止中」と案内する。「再開する」を押すと onResume を呼ぶ
 */
export function PauseOverlay({ onResume }: { onResume: () => void }) {
  return (
    <View accessibilityViewIsModal style={styles.overlay}>
      <View style={styles.lamp} />
      <Text accessibilityRole="header" style={styles.title}>一時停止中</Text>
      <Text style={styles.text}>本文と設問を隠しています。再開するとタイマーが動きます。</Text>
      <View style={styles.action}>
        <PrimaryButton label="再開する" onPress={onResume} />
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  action: {
    marginTop: 24,
  },
  lamp: {
    backgroundColor: THEME_COLORS.heat0,
    borderColor: THEME_COLORS.lineStrong,
    borderRadius: 4,
    borderWidth: 1,
    height: 16,
    width: 16,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    backgroundColor: THEME_COLORS.canvas,
    justifyContent: "center",
    padding: 32,
    zIndex: 40,
  },
  text: {
    color: THEME_COLORS.fgMuted,
    fontSize: 14,
    lineHeight: 21,
    marginTop: 8,
    textAlign: "center",
  },
  title: {
    color: THEME_COLORS.fg,
    fontSize: 18,
    fontWeight: "600",
    marginTop: 18,
  },
})
