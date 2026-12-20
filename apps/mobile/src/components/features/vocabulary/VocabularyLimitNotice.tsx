import { StyleSheet, Text, View } from "react-native"

import { THEME_COLORS } from "@/const/design-theme"
import type { VocabularyLimitNoticeContent } from "@/features/vocabulary/vocabulary-limit"

/**
 * Free の単語帳の上限に当たったことの案内（notice の見出しと文）を表示する
 */
export function VocabularyLimitNotice({ notice }: { notice: VocabularyLimitNoticeContent }) {
  return (
    <View style={styles.notice}>
      <Text style={styles.heading}>{notice.heading}</Text>
      <Text style={styles.message}>{notice.message}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  heading: {
    color: THEME_COLORS.fg,
    fontSize: 14,
    fontWeight: "600",
  },
  message: {
    color: THEME_COLORS.fgMuted,
    fontSize: 14,
    lineHeight: 21,
    marginTop: 4,
  },
  notice: {
    alignSelf: "stretch",
    backgroundColor: THEME_COLORS.raised,
    borderColor: THEME_COLORS.line,
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
})
