import { StyleSheet, Text, View } from "react-native"

import { SecondaryButton } from "@/components/ui/SecondaryButton"
import { THEME_COLORS } from "@/const/design-theme"

/**
 * 期限（開始から 24 時間）を過ぎて提出できなくなった挑戦であることを知らせ、問題を開き直せば新しく挑戦できると案内する。
 * 「読解の一覧へ」を押すと onBackToList を呼ぶ
 */
export function ExpiredNotice({ onBackToList }: { onBackToList: () => void }) {
  return (
    <View style={styles.container}>
      <Text accessibilityRole="header" style={styles.title}>この挑戦は期限切れです</Text>
      <Text style={styles.text}>開始から 24 時間が過ぎたため、この挑戦は提出できません。問題を開くと、新しく挑戦できます。</Text>
      <View style={styles.action}>
        <SecondaryButton label="読解の一覧へ" onPress={onBackToList} />
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  action: {
    marginTop: 20,
    minWidth: 160,
  },
  container: {
    alignItems: "center",
    flex: 1,
    justifyContent: "center",
    padding: 24,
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
  },
})
