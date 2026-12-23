import { isAxiosError } from "axios"
import { useLocalSearchParams, useRouter } from "expo-router"
import { useEffect, useState } from "react"
import { ActivityIndicator, StyleSheet, Text, View } from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"

import { getAttemptPathParamSchema, type GetAttemptResponse } from "@repo/api-schema"

import { ResultScreen } from "@/components/features/attempt/ResultScreen"
import { appStyles } from "@/components/ui/app-styles"
import { SecondaryButton } from "@/components/ui/SecondaryButton"
import { THEME_COLORS } from "@/const/design-theme"
import { removeAttemptProgress } from "@/features/attempt/attempt-progress"
import { attemptApi } from "@/features/attempt/attempt.api"
import { useAttemptStore } from "@/features/attempt/attempt.store"

type LoadState =
  | { kind: "error" }
  | { kind: "loading" }
  | { kind: "notFound" }
  | { attempt: GetAttemptResponse, kind: "ready" }

/**
 * 結果画面の最初の読み込みの状態を決める。挑戦 ID が不正なら notFound、store（attempt.store）に提出済みの挑戦があれば ready
 * （提出の直後は通信を待たない）、無い・まだ挑戦中の値しか無いとき（学習履歴から開いた・アプリを再起動した）は loading を返す
 */
const readInitialLoadState = (attemptId: number | null): LoadState => {
  if (attemptId === null) return { kind: "notFound" }
  const attempt = useAttemptStore.getState().attemptsById[attemptId]
  return attempt?.status === "submitted" ? { attempt, kind: "ready" } : { kind: "loading" }
}

/**
 * 提出した挑戦の結果画面。提出済みなら結果（ResultScreen）を表示し、まだ挑戦中なら解答画面に置き換え、期限切れなら読解の一覧に戻る。
 * 表示できない・読み込めないときはその知らせと、読解の一覧へ・再読み込みのボタンを出す
 */
export default function AttemptResultScreen() {
  const router = useRouter()
  const params = useLocalSearchParams<{ id: string }>()
  const parsedId = getAttemptPathParamSchema.safeParse({ id: params.id })
  const attemptId = parsedId.success ? parsedId.data.id : null
  const setStoreAttempt = useAttemptStore(state => state.setStoreAttempt)

  const [loadState, setLoadState] = useState<LoadState>(() => readInitialLoadState(attemptId))

  useEffect(() => {
    if (attemptId === null || loadState.kind !== "loading") return
    let isActive = true
    /**
     * 挑戦を取得して store と画面に入れる。存在しない（404）なら notFound、ほかの失敗は error にする。画面を離れた後に届いた結果は捨てる
     */
    const fetchAttemptResult = async () => {
      try {
        const attempt = await attemptApi.getDetail(attemptId)
        if (!isActive) return
        setStoreAttempt(attempt)
        setLoadState({ attempt, kind: "ready" })
      } catch (error) {
        if (!isActive) return
        if (isAxiosError(error) && error.response?.status === 404) {
          setLoadState({ kind: "notFound" })
          return
        }
        console.warn("Failed to fetch attempt result:", error)
        setLoadState({ kind: "error" })
      }
    }
    void fetchAttemptResult()
    return () => {
      isActive = false
    }
  }, [attemptId, loadState.kind, setStoreAttempt])

  const status = loadState.kind === "ready" ? loadState.attempt.status : null

  /**
   * 提出済みなら端末の途中経過を消す（解答画面の提出では消さない。提出に失敗しても回答が残るように）
   */
  useEffect(() => {
    if (attemptId === null || status === null) return
    if (status === "submitted") void removeAttemptProgress(attemptId)
    else if (status === "in_progress") router.replace(`/attempts/${attemptId}`)
    else router.dismissTo("/passages")
  }, [attemptId, router, status])

  /**
   * 上に積んだ画面を閉じて、読解の一覧のタブに戻る
   */
  const goBackToPassageList = () => router.dismissTo("/passages")

  /**
   * 読み込みの状態を loading に戻して、挑戦を取り直す
   */
  const reloadAttempt = () => setLoadState({ kind: "loading" })

  if (loadState.kind === "ready" && loadState.attempt.status === "submitted") {
    return <ResultScreen result={loadState.attempt} />
  }

  return (
    <SafeAreaView edges={["top", "bottom"]} style={appStyles.screen}>
      {(loadState.kind === "loading" || loadState.kind === "ready") && (
        <View style={styles.center}>
          <ActivityIndicator color={THEME_COLORS.amber} />
        </View>
      )}

      {loadState.kind === "notFound" && (
        <View style={styles.center}>
          <Text style={styles.message}>この結果は表示できません。</Text>
          <View style={styles.action}>
            <SecondaryButton label="読解の一覧へ" onPress={goBackToPassageList} />
          </View>
        </View>
      )}

      {loadState.kind === "error" && (
        <View style={styles.center}>
          <Text style={styles.message}>結果を読み込めませんでした。</Text>
          <View style={styles.action}>
            <SecondaryButton label="再読み込み" onPress={reloadAttempt} />
          </View>
        </View>
      )}
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  action: {
    marginTop: 16,
    minWidth: 160,
  },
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
})
