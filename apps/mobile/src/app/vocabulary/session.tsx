import { useCallback, useEffect, useState } from "react"
import { ActivityIndicator, StyleSheet, Text, View } from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"

import type { VocabularyCard } from "@/components/features/vocabulary/PaperCard"
import { SessionTopBar, VocabularySession } from "@/components/features/vocabulary/VocabularySession"
import { appStyles } from "@/components/ui/app-styles"
import { SecondaryButton } from "@/components/ui/SecondaryButton"
import { THEME_COLORS } from "@/const/design-theme"
import { buildVocabularyLimitNotices, type VocabularyLimitNotices } from "@/features/vocabulary/vocabulary-limit"
import { hasReachedDailyNewWordLimit } from "@/features/vocabulary/vocabulary-session"
import { vocabularyApi } from "@/features/vocabulary/vocabulary.api"

type SessionState =
  | { kind: "error" }
  | { kind: "loading" }
  | {
    cards: VocabularyCard[]
    isNewWordLimitReached: boolean
    kind: "ready"
    limitNotices: VocabularyLimitNotices
    nextDueDate: string | null
    todayRemainingCount: number
  }

/**
 * 単語帳の 1 回分の画面。取得したカードをめくって答える画面（VocabularySession）を表示し、読み込み中・読み込めないときは上部バーと、
 * 読み込み中の表示か再読み込みのボタンを出す
 */
export default function VocabularySessionScreen() {
  const [sessionState, setSessionState] = useState<SessionState>({ kind: "loading" })

  /**
   * 1 回分のカードを取得して表示する。カードが 0 枚なら、次に復習のカードが出る日と、新しい単語を 1 日の上限まで出し終えたかと、
   * Free の上限で今日出せないカードがあるかも取得する。失敗したらエラーの表示にする
   */
  const fetchVocabularySession = useCallback(async () => {
    try {
      const session = await vocabularyApi.getSession()
      const summary = session.cards.length === 0 ? await vocabularyApi.getSummary() : null
      setSessionState({
        cards: session.cards,
        isNewWordLimitReached: summary !== null && hasReachedDailyNewWordLimit(summary),
        kind: "ready",
        limitNotices: summary === null ? { cards: null, dailyReviews: null } : buildVocabularyLimitNotices(summary),
        nextDueDate: summary?.next_due_date ?? null,
        todayRemainingCount: session.remaining_count,
      })
    } catch (error) {
      console.warn("Failed to fetch vocabulary session:", error)
      setSessionState({ kind: "error" })
    }
  }, [])

  useEffect(() => {
    void fetchVocabularySession()
  }, [fetchVocabularySession])

  /**
   * 読み込み中の表示に戻して、1 回分のカードを取り直す
   */
  const reloadVocabularySession = () => {
    /**
     * 読み込み中は VocabularySession を外すので、前の回の state は持ち越さない
     */
    setSessionState({ kind: "loading" })
    void fetchVocabularySession()
  }

  if (sessionState.kind === "ready") {
    return (
      <VocabularySession
        cards={sessionState.cards}
        isNewWordLimitReached={sessionState.isNewWordLimitReached}
        limitNotices={sessionState.limitNotices}
        nextDueDate={sessionState.nextDueDate}
        todayRemainingCount={sessionState.todayRemainingCount}
        onNextSession={reloadVocabularySession}
      />
    )
  }

  return (
    <SafeAreaView edges={["top"]} style={appStyles.screen}>
      <SessionTopBar answeredCount={0} total={0} />
      <View style={styles.center}>
        {sessionState.kind === "loading" ? (
          <ActivityIndicator color={THEME_COLORS.amber} />
        ) : (
          <>
            <Text style={styles.message}>読み込めませんでした。</Text>
            <View style={styles.reload}>
              <SecondaryButton label="再読み込み" onPress={reloadVocabularySession} />
            </View>
          </>
        )}
      </View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  center: {
    alignItems: "center",
    flex: 1,
    justifyContent: "center",
    padding: 20,
  },
  message: {
    color: THEME_COLORS.fg,
    fontSize: 15,
    textAlign: "center",
  },
  reload: {
    marginTop: 16,
    minWidth: 160,
  },
})
