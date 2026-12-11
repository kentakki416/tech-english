import { Linking, type StyleProp, StyleSheet, Text, type TextStyle } from "react-native"

import { THEME_COLORS } from "@/const/design-theme"

/**
 * children を、押すと url を OS のブラウザで開く（アプリを離れる）リンクの文字で表示する。開けなかったときは警告のログだけ出す
 */
export function ExternalLinkText({ children, style, url }: { children: React.ReactNode, style?: StyleProp<TextStyle>, url: string }) {
  return (
    <Text
      accessibilityRole="link"
      style={[styles.link, style]}
      onPress={() => {
        Linking.openURL(url).catch((error: unknown) => console.warn("Failed to open url:", error))
      }}
    >
      {children}
    </Text>
  )
}

const styles = StyleSheet.create({
  link: {
    textDecorationColor: THEME_COLORS.lineStrong,
    textDecorationLine: "underline",
  },
})
