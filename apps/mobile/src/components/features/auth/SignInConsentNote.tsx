import { Pressable, StyleSheet, Text, View } from "react-native"

import { MIN_TOUCH_SIZE, THEME_COLORS } from "@/const/design-theme"
import { LEGAL_DOCUMENT_BY_SLUG, type LegalDocument } from "@/features/legal/legal-documents"
import { openInAppBrowser } from "@/libs/in-app-browser"

/**
 * 同意の文の中の文書の名前を、押すとその文書の web の頁をアプリの中のブラウザで開くリンクで表示する
 */
function ConsentLink({ document }: { document: LegalDocument }) {
  return (
    <Pressable accessibilityRole="link" style={styles.link} onPress={() => openInAppBrowser(document.url)}>
      {({ pressed }) => <Text style={[styles.text, styles.linkText, pressed && styles.linkTextPressed]}>{document.title}</Text>}
    </Pressable>
  )
}

/**
 * ログインすると利用規約とプライバシーポリシーに同意したものとみなす文を表示する。2 つの文書の名前は、押すとその web の頁をアプリの中のブラウザで開くリンクにする
 */
export function SignInConsentNote() {
  /**
   * 文の中のリンクを Text の入れ子にすると押せる範囲が 1 行の高さに縮むので、文を区切りごとに並べ、リンクだけを MIN_TOUCH_SIZE の高さにする
   */
  return (
    <View style={styles.sentence}>
      <Text style={styles.text}>ログインすると</Text>
      <ConsentLink document={LEGAL_DOCUMENT_BY_SLUG.terms} />
      <Text style={styles.text}>と</Text>
      <ConsentLink document={LEGAL_DOCUMENT_BY_SLUG.privacy} />
      <Text style={styles.text}>に</Text>
      <Text style={styles.text}>同意したものとみなします。</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  link: {
    justifyContent: "center",
    minHeight: MIN_TOUCH_SIZE,
  },
  linkText: {
    color: THEME_COLORS.fg,
    textDecorationColor: THEME_COLORS.lineStrong,
    textDecorationLine: "underline",
  },
  linkTextPressed: {
    color: THEME_COLORS.amberBright,
  },
  sentence: {
    alignItems: "center",
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    marginTop: 4,
  },
  text: {
    color: THEME_COLORS.fgMuted,
    fontSize: 12,
    lineHeight: 18,
  },
})
