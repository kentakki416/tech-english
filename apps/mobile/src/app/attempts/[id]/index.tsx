import { isAxiosError } from "axios"
import { useLocalSearchParams, useRouter } from "expo-router"
import { useEffect, useState } from "react"
import { ActivityIndicator, StyleSheet, Text, View } from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"

import { getAttemptPathParamSchema, type GetAttemptResponse } from "@repo/api-schema"

import { ExpiredNotice } from "@/components/features/attempt/ExpiredNotice"
import { SolvingScreen } from "@/components/features/attempt/SolvingScreen"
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
 * 解答画面の最初の読み込みの状態を決める。挑戦 ID が不正なら notFound、store（attempt.store）に挑戦があれば ready（通信を待たずに描画する）、
 * 無ければ loading を返す
 */
const readInitialLoadState = (attemptId: number | null): LoadState => {
  if (attemptId === null) return { kind: "notFound" }
  /**
   * ストアの値は開いたときに 1 回だけ読む（提出でストアが結果に変わっても、この画面は描き直さない）
   */
  const attempt = useAttemptStore.getState().attemptsById[attemptId]
  return attempt ? { attempt, kind: "ready" } : { kind: "loading" }
}

/**
 * 挑戦の解答画面。挑戦中なら解答（SolvingScreen）を表示し、提出済みなら結果画面に置き換え、期限切れなら期限切れの知らせと読解の一覧へのボタンを出す。
 * 表示できない・読み込めないときはその知らせと、読解の一覧へ・再読み込みのボタンを出す
 */
export default function AttemptScreen() {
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
    const fetchAttempt = async () => {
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
        console.warn("Failed to fetch attempt:", error)
        setLoadState({ kind: "error" })
      }
    }
    void fetchAttempt()
    return () => {
      isActive = false
    }
  }, [attemptId, loadState.kind, setStoreAttempt])

  const isSubmitted = loadState.kind === "ready" && loadState.attempt.status === "submitted"
  const isExpired = loadState.kind === "ready" && loadState.attempt.status === "expired"

  useEffect(() => {
    if (isSubmitted && attemptId !== null) router.replace(`/attempts/${attemptId}/result`)
  }, [attemptId, isSubmitted, router])

  /**
   * 期限切れの挑戦はもう提出できないので、端末の途中経過を消す
   */
  useEffect(() => {
    if (isExpired && attemptId !== null) void removeAttemptProgress(attemptId)
  }, [attemptId, isExpired])

  /**
   * 上に積んだ画面を閉じて、読解の一覧のタブに戻る
   */
  const goBackToPassageList = () => router.dismissTo("/passages")

  /**
   * 読み込みの状態を loading に戻して、挑戦を取り直す
   */
  const reloadAttempt = () => setLoadState({ kind: "loading" })

  if (loadState.kind === "ready" && loadState.attempt.status === "in_progress") {
    return <SolvingScreen attempt={loadState.attempt} />
  }

  return (
    <SafeAreaView edges={["top", "bottom"]} style={appStyles.screen}>
      {isExpired && <ExpiredNotice onBackToList={goBackToPassageList} />}

      {(loadState.kind === "loading" || isSubmitted) && (
        <View style={styles.center}>
          <ActivityIndicator color={THEME_COLORS.amber} />
        </View>
      )}

      {loadState.kind === "notFound" && (
        <View style={styles.center}>
          <Text style={styles.message}>この挑戦は表示できません。</Text>
          <View style={styles.action}>
            <SecondaryButton label="読解の一覧へ" onPress={goBackToPassageList} />
          </View>
        </View>
      )}

      {loadState.kind === "error" && (
        <View style={styles.center}>
          <Text style={styles.message}>挑戦を読み込めませんでした。</Text>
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
