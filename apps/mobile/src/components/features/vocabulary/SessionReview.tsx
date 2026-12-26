import { useRouter } from "expo-router"
import { useEffect, useRef, useState } from "react"
import { AccessibilityInfo, Platform, Pressable, StyleSheet, Text, View } from "react-native"

import type { ReviewVocabularyCardRequest } from "@repo/api-schema"

import { appStyles } from "@/components/ui/app-styles"
import { PrimaryButton } from "@/components/ui/PrimaryButton"
import { SecondaryButton } from "@/components/ui/SecondaryButton"
import { THEME_COLORS, THEME_FONTS } from "@/const/design-theme"
import { countTodayVocabularyCards, describeNextSessionLabel, describeRemainingCards } from "@/features/vocabulary/vocabulary-session"
import { vocabularyApi } from "@/features/vocabulary/vocabulary.api"

import type { VocabularyCard } from "./PaperCard"

/**
 * 1 枚の答え。clientReviewId は送り直しでも同じ値を使う（API が冪等）
 */
export type CardAnswer = {
  activeSeconds: number
  clientReviewId: string
  grade: ReviewVocabularyCardRequest["grade"]
  lemma: string
  saveStatus: "failed" | "saved" | "saving"
}

/**
 * 答えの保存の状態が saveStatusKey のときに数え直した今日の残りの枚数。数え直せなければ count は null
 */
type CheckedTodayRemaining = { count: number | null, saveStatusKey: string }

/**
 * 答えた結果を、total の数だけ並べた四角で表示する。覚えた・まだで色を分け、次に答えるカードの四角に印を付ける
 */
export function ProgressSquares({ answers, total }: { answers: Pick<CardAnswer, "grade">[], total: number }) {
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.squares}>
      {Array.from({ length: total }, (_, index) => {
        const grade = answers[index]?.grade
        return (
          <View
            key={index}
            style={[
              styles.square,
              grade === "remembered" && styles.squareRemembered,
              grade === "forgot" && styles.squareForgot,
              grade === undefined && index === answers.length && styles.squareCurrent,
            ]}
          />
        )
      })}
    </View>
  )
}

/**
 * 単語帳の 1 回分のふりかえりに、覚えた・まだの数と四角、今日の残りの枚数、保存できなかったカードの数、まだの単語の一覧を表示する。
 * 「もう一度送る」で onRetrySave、「次の N 枚へ」で onNextSession を呼び、「単語帳のトップへ」で前の画面に戻る。
 * 答えの保存が終わるたびに api の summary で今日の残りを数え直し、残りの文と次の行き先はその数で出す（数え直せなければ todayRemainingCount）。
 * 今日の残りが 0 枚で保存と数え直しも終わっていれば、「次の N 枚へ」の代わりにマイページのタブへ戻るボタンを出す。保存中・数え直し中は次へ進めない。
 * 出たときに読み上げのフォーカスを見出しへ移し、保存できなかったカードが増えたら iOS でも読み上げる（Android は accessibilityLiveRegion）
 */
export function SessionReview({
  answers,
  cards,
  todayRemainingCount,
  onNextSession,
  onRetrySave,
}: {
  answers: CardAnswer[]
  cards: VocabularyCard[]
  /**
   * 1 回分を始めた時点の今日の残りの枚数（この 1 回分のカードを除く）
   */
  todayRemainingCount: number
  onNextSession: () => void
  onRetrySave: () => void
}) {
  const router = useRouter()
  const rememberedCount = answers.filter(item => item.grade === "remembered").length
  const forgotCards = cards.filter((_, index) => answers[index]?.grade === "forgot")
  const failedCount = answers.filter(item => item.saveStatus === "failed").length
  const isSaving = answers.some(item => item.saveStatus === "saving")
  const titleRef = useRef<Text>(null)
  const saveStatusKey = answers.map(item => item.saveStatus).join(",")
  const [checkedTodayRemaining, setCheckedTodayRemaining] = useState<CheckedTodayRemaining | null>(null)

  useEffect(() => {
    if (isSaving) return
    let isStale = false
    /**
     * api の summary で今日の残りを数え直して checkedTodayRemaining に入れる。読めなければ count を null にする
     */
    const recountTodayRemaining = async () => {
      try {
        const summary = await vocabularyApi.getSummary()
        if (!isStale) setCheckedTodayRemaining({ count: countTodayVocabularyCards(summary), saveStatusKey })
      } catch (error) {
        console.warn("Failed to recount vocabulary cards for today:", error)
        if (!isStale) setCheckedTodayRemaining({ count: null, saveStatusKey })
      }
    }
    /**
     * 1 回分の中で定着した単語の分だけ Free のカードの上限に空きができると、今日の残りが 1 回分を始めた時点より増えるので、
     * 保存が終わるたびに（送り直しの後も）数え直す
     */
    void recountTodayRemaining()
    return () => {
      isStale = true
    }
  }, [isSaving, saveStatusKey])

  const checkedTodayRemainingCount = checkedTodayRemaining?.saveStatusKey === saveStatusKey ? checkedTodayRemaining.count : null
  const isCheckingRemaining = !isSaving && checkedTodayRemaining?.saveStatusKey !== saveStatusKey
  const latestTodayRemainingCount = checkedTodayRemainingCount ?? todayRemainingCount
  const isRemainingPending = isSaving || isCheckingRemaining

  /**
   * react-native-web には sendAccessibilityEvent が無いので、iOS / Android だけ
   */
  useEffect(() => {
    if (Platform.OS !== "web" && titleRef.current) AccessibilityInfo.sendAccessibilityEvent(titleRef.current, "focus")
  }, [])

  useEffect(() => {
    if (failedCount > 0 && Platform.OS === "ios") AccessibilityInfo.announceForAccessibility(`保存できなかったカードが ${failedCount} 枚あります。`)
  }, [failedCount])

  return (
    <View style={styles.review}>
      <Text ref={titleRef} accessibilityRole="header" style={styles.title}>ふりかえり</Text>
      <Text accessibilityLabel={`覚えた ${rememberedCount}、まだ ${answers.length - rememberedCount}`} style={styles.score}>
        <Text style={appStyles.caption}>覚えた  </Text>
        <Text style={styles.remembered}>{rememberedCount}</Text>
        <Text style={styles.slash}>  /  </Text>
        <Text style={styles.forgot}>{answers.length - rememberedCount}</Text>
        <Text style={appStyles.caption}>  まだ</Text>
      </Text>
      <View style={styles.squaresRow}><ProgressSquares answers={answers} total={answers.length} /></View>
      {/**
        * 数え直す前の数で「これで終わりです」と出してから残りの枚数に変わらないよう、保存と数え直しが終わるまで見せない（高さは残す）
        */}
      <Text
        accessibilityElementsHidden={isRemainingPending}
        importantForAccessibility={isRemainingPending ? "no-hide-descendants" : "auto"}
        style={[appStyles.caption, styles.remaining, isRemainingPending && styles.remainingPending]}
      >
        {describeRemainingCards(latestTodayRemainingCount)}
      </Text>

      {failedCount > 0 && (
        <View accessibilityLiveRegion="polite" style={styles.failure}>
          <Text style={styles.failureText}>保存できなかったカードが {failedCount} 枚あります。</Text>
          <Pressable
            accessibilityRole="button"
            onPress={onRetrySave}
            style={({ pressed }) => [styles.failureButton, pressed && styles.failureButtonPressed]}
          >
            <Text style={styles.failureText}>もう一度送る</Text>
          </Pressable>
        </View>
      )}

      {forgotCards.length > 0 && (
        <View style={styles.forgotSection}>
          <Text style={appStyles.sectionTitle}>まだの単語</Text>
          <Text style={[appStyles.caption, styles.forgotLead]}>明日、もう一度出ます。</Text>
          {forgotCards.map(card => (
            <View key={card.lemma} style={styles.forgotRow}>
              <Text style={styles.forgotSurface}>{card.surface}</Text>
              <Text style={styles.forgotMeaning}>{card.short_meaning_ja}</Text>
            </View>
          ))}
        </View>
      )}

      <View style={styles.actions}>
        {/**
          * 保存中は押せなくする（取り直した 1 回分に、保存前のカードがまた出ないように）。
          * 残りが 0 枚でも、保存の途中で離れると最後の答えの保存の失敗を見ないまま終わるので、保存の後まで次の行き先を出さない。
          * 数え直し中も、始めた時点の数で行き先（マイページか次の 1 回分か）を決めないよう押せなくする
          */}
        {latestTodayRemainingCount === 0 && !isRemainingPending ? (
          <PrimaryButton label="マイページへ" onPress={() => router.dismissTo("/")} />
        ) : (
          <PrimaryButton
            isDisabled={isRemainingPending}
            label={isSaving ? "保存しています…" : isCheckingRemaining ? "読み込んでいます…" : describeNextSessionLabel(latestTodayRemainingCount)}
            onPress={onNextSession}
          />
        )}
        <SecondaryButton label="単語帳のトップへ" onPress={() => router.back()} />
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  actions: {
    gap: 10,
    marginTop: 28,
  },
  failure: {
    alignItems: "center",
    backgroundColor: THEME_COLORS.wrongWash,
    borderColor: "rgba(240, 140, 140, 0.5)",
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: "row",
    gap: 12,
    justifyContent: "space-between",
    marginTop: 20,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  failureButton: {
    borderColor: "rgba(240, 140, 140, 0.6)",
    borderRadius: 6,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  failureButtonPressed: {
    backgroundColor: "rgba(240, 140, 140, 0.15)",
  },
  failureText: {
    color: THEME_COLORS.fg,
    flexShrink: 1,
    fontSize: 13,
  },
  forgot: {
    color: THEME_COLORS.fg,
    fontSize: 36,
    fontVariant: ["tabular-nums"],
    fontWeight: "700",
  },
  forgotLead: {
    marginBottom: 6,
    marginTop: 2,
  },
  forgotMeaning: {
    color: THEME_COLORS.fgMuted,
    flex: 1,
    fontSize: 13,
    lineHeight: 20,
  },
  forgotRow: {
    borderColor: THEME_COLORS.line,
    borderTopWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    gap: 12,
    paddingVertical: 12,
  },
  forgotSection: {
    marginTop: 28,
  },
  forgotSurface: {
    color: THEME_COLORS.fg,
    fontFamily: THEME_FONTS.reading,
    fontSize: 16,
    width: 120,
  },
  remembered: {
    color: THEME_COLORS.amber,
    fontSize: 36,
    fontVariant: ["tabular-nums"],
    fontWeight: "700",
  },
  remaining: {
    marginTop: 8,
    textAlign: "center",
  },
  remainingPending: {
    opacity: 0,
  },
  review: {
    paddingVertical: 16,
  },
  score: {
    marginTop: 8,
    textAlign: "center",
  },
  slash: {
    color: THEME_COLORS.fgFaint,
  },
  square: {
    backgroundColor: THEME_COLORS.heat0,
    borderRadius: 2,
    height: 10,
    width: 10,
  },
  squareCurrent: {
    borderColor: "rgba(221, 226, 234, 0.6)",
    borderWidth: 1,
  },
  squareForgot: {
    backgroundColor: THEME_COLORS.wrongWash,
    borderColor: "rgba(240, 140, 140, 0.7)",
    borderWidth: 1,
  },
  squareRemembered: {
    backgroundColor: THEME_COLORS.amber,
    shadowColor: THEME_COLORS.amber,
    shadowOpacity: 0.6,
    shadowRadius: 4,
  },
  squares: {
    flexDirection: "row",
    gap: 4,
  },
  squaresRow: {
    alignItems: "center",
    marginTop: 12,
  },
  title: {
    color: THEME_COLORS.fgMuted,
    fontSize: 13,
    textAlign: "center",
  },
})
