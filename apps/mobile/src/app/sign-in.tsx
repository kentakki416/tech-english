import { Ionicons } from "@expo/vector-icons"
import { StatusBar } from "expo-status-bar"
import { useCallback, useState } from "react"
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"

import { DEMO_BLOCKS, DEMO_GLOSSARY, lookUpDemoDictionary } from "@/components/features/auth/sign-in-demo-data"
import { SignInConsentNote } from "@/components/features/auth/SignInConsentNote"
import { PassageReader } from "@/components/features/passage/PassageReader"
import { useWordCard, WordCard } from "@/components/features/passage/WordCard"
import { appStyles } from "@/components/ui/app-styles"
import { Wordmark } from "@/components/ui/Wordmark"
import { THEME_COLORS, THEME_FONTS } from "@/const/design-theme"
import { signInAsDevUser, signInWithGitHub } from "@/features/auth/auth.session"

/**
 * 開発用のログインで使う seed 済みのユーザー（apps/web の `/api/dev/login` と同じ）
 */
const DEV_LOGIN_USERS = [
  { email: "alice@dev.local", name: "alice" },
  { email: "bob@dev.local", name: "bob" },
] as const

/**
 * ログイン画面。見出し・説明と、単語をタップすると意味が出て段落を長押しすると和訳になる本文を表示し、最初の画面でその体験を試せるようにする。
 * 「GitHub でログイン」でログインし、失敗したらその知らせを出す。ボタンの下に、ログインすると利用規約とプライバシーポリシーに同意したとみなす文を出す。
 * 開発中は dev ユーザーでログインするリンクも出す
 */
export default function SignInScreen() {
  const [translatedBlocks, setTranslatedBlocks] = useState<Set<number>>(new Set())
  const [peekBlock, setPeekBlock] = useState<number | null>(null)
  const { closeWordCard, showWordCard, wordCard } = useWordCard()
  const [isSigningIn, setIsSigningIn] = useState(false)
  const [isFailed, setIsFailed] = useState(false)

  /**
   * 長押しで出した段落の和訳を消す
   */
  const endPeek = useCallback(() => setPeekBlock(null), [])

  /**
   * 段落の和訳を出し入れする。出せる段落は 1 つだけで、別の段落を押すとそちらに替わる
   */
  const toggleBlockTranslation = useCallback((blockIndex: number) => {
    setTranslatedBlocks(currentTranslatedBlocks => (currentTranslatedBlocks.has(blockIndex) ? new Set() : new Set([blockIndex])))
  }, [])

  /**
   * GitHub でログインする。終わるまでボタンを押せなくし、失敗したら失敗の知らせを出す。取り消したときは知らせを出さずにボタンを戻す
   */
  const pressSignIn = async () => {
    setIsSigningIn(true)
    setIsFailed(false)
    const signInResult = await signInWithGitHub()
    /**
     * 成功したときはこの画面が外れるので、状態を戻すのは失敗・取り消しのときだけ
     */
    if (signInResult === "signedIn") return
    setIsFailed(signInResult === "failed")
    setIsSigningIn(false)
  }

  /**
   * 開発用に、email の dev ユーザーでログインする。終わるまでボタンを押せなくし、失敗したら失敗の知らせを出す
   */
  const pressDevSignIn = async (email: string) => {
    setIsSigningIn(true)
    setIsFailed(false)
    const signInResult = await signInAsDevUser(email)
    if (signInResult === "signedIn") return
    setIsFailed(true)
    setIsSigningIn(false)
  }

  return (
    <SafeAreaView edges={["top", "bottom"]} style={appStyles.screen}>
      <StatusBar style="light" />
      {/**
        * 単語のカードを、下のログインの区画の高さに依らずその上に出すため、本文の領域を包んでその中で下に寄せる
        */}
      <View style={styles.body}>
        <ScrollView contentContainerStyle={styles.content}>
          <Wordmark />
          <Text style={styles.headline}>公式ドキュメントの{"\n"}英語で、毎日 1 問。</Text>
          <Text style={styles.lead}>GitHub の README や公式ドキュメントの実際の英文を読んで、4 択の設問に答える長文読解です。</Text>

          <View style={[appStyles.card, styles.demo]}>
            <View style={styles.demoHeader}>
              <Text style={appStyles.caption}>React 公式ドキュメント</Text>
            </View>
            <View style={{ paddingRight: 14, paddingTop: 14 }}>
              {/**
                * 画面全体の ScrollView の中に置くので、本文の FlatList はスクロールさせない（1 段落だけ）
                */}
              <PassageReader
                blocks={DEMO_BLOCKS}
                fontSize={15}
                glossary={DEMO_GLOSSARY}
                peekBlock={peekBlock}
                scrollEnabled={false}
                translatedBlocks={translatedBlocks}
                onLookupDictionary={lookUpDemoDictionary}
                onPeekEnd={endPeek}
                onPeekStart={setPeekBlock}
                onToggleTranslation={toggleBlockTranslation}
                onWordCard={showWordCard}
              />
            </View>
            <Text style={styles.demoNote}>単語をタップすると意味が出ます。段落を長押しすると、押している間だけ和訳になります。</Text>
          </View>
        </ScrollView>

        {wordCard && (
          <View style={styles.wordCardWrapper}>
            <WordCard content={wordCard} onClose={closeWordCard} />
          </View>
        )}
      </View>

      <View style={styles.footer}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ busy: isSigningIn, disabled: isSigningIn }}
          disabled={isSigningIn}
          onPress={pressSignIn}
          style={({ pressed }) => [styles.githubButton, pressed && { opacity: 0.85 }, isSigningIn && { opacity: 0.6 }]}
        >
          <Ionicons color={THEME_COLORS.canvas} name="logo-github" size={20} />
          <Text style={styles.githubText}>GitHub でログイン</Text>
        </Pressable>
        {isFailed && (
          <Text accessibilityRole="alert" style={styles.error}>ログインに失敗しました。もう一度お試しください。</Text>
        )}
        <SignInConsentNote />
        <Text style={styles.footnote}>初回はアカウントが自動で作られます。GitHub のリポジトリにはアクセスしません。</Text>
        {__DEV__ && (
          <Text style={styles.devLogin}>
            Dev Login:{" "}
            {DEV_LOGIN_USERS.map((user, index) => (
              <Text key={user.email}>
                {index > 0 && " / "}
                <Text
                  accessibilityRole="link"
                  disabled={isSigningIn}
                  onPress={async () => pressDevSignIn(user.email)}
                  style={styles.devLoginLink}
                >
                  {user.name}
                </Text>
              </Text>
            ))}
          </Text>
        )}
      </View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  body: {
    flex: 1,
  },
  content: {
    padding: 20,
    paddingBottom: 24,
  },
  demo: {
    marginTop: 24,
    overflow: "hidden",
  },
  demoHeader: {
    alignItems: "center",
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: THEME_COLORS.line,
    flexDirection: "row",
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  demoNote: {
    borderColor: THEME_COLORS.line,
    borderTopWidth: StyleSheet.hairlineWidth,
    color: THEME_COLORS.fgMuted,
    fontSize: 12,
    lineHeight: 18,
    padding: 12,
  },
  devLogin: {
    color: THEME_COLORS.fgFaint,
    fontFamily: THEME_FONTS.code,
    fontSize: 11,
    marginTop: 8,
    textAlign: "center",
  },
  devLoginLink: {
    color: THEME_COLORS.fgMuted,
    textDecorationLine: "underline",
  },
  error: {
    color: THEME_COLORS.wrong,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 10,
    textAlign: "center",
  },
  footer: {
    borderColor: THEME_COLORS.line,
    borderTopWidth: StyleSheet.hairlineWidth,
    padding: 16,
  },
  footnote: {
    color: THEME_COLORS.fgFaint,
    fontSize: 11,
    lineHeight: 17,
    marginTop: 10,
    textAlign: "center",
  },
  githubButton: {
    alignItems: "center",
    backgroundColor: THEME_COLORS.fg,
    borderRadius: 10,
    flexDirection: "row",
    gap: 10,
    height: 50,
    justifyContent: "center",
  },
  githubText: {
    color: THEME_COLORS.canvas,
    fontSize: 16,
    fontWeight: "700",
  },
  headline: {
    color: THEME_COLORS.fg,
    fontSize: 28,
    fontWeight: "700",
    lineHeight: 40,
    marginTop: 28,
  },
  lead: {
    color: THEME_COLORS.fgMuted,
    fontSize: 14,
    lineHeight: 24,
    marginTop: 12,
  },
  wordCardWrapper: {
    bottom: 12,
    left: 12,
    position: "absolute",
    right: 12,
  },
})
